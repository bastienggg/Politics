"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { EMBLEM_IDS } from "@/lib/game/config";
import { NoBoosterError, openBooster, quickSell, QuickSellError } from "@/lib/game/engine";
import { requireOnboardedUser, requireUser } from "@/lib/session";
import { fieldErrors, usernameSchema } from "@/lib/validation";

export type GameActionState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  /** Page où aller ensuite, par un rechargement complet. */
  next?: string;
};

// ─────────────────────────────────────────────────────────────
// Profil (pseudo et emblème), juste après l'inscription
// ─────────────────────────────────────────────────────────────

const profileSchema = z.object({
  username: usernameSchema,
  emblem: z.enum(EMBLEM_IDS, { error: "Choisis un emblème." }),
});

export async function saveProfile(_prev: GameActionState, form: FormData): Promise<GameActionState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse({ username: form.get("username"), emblem: form.get("emblem") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const taken = await db.user.findFirst({
    where: { username: { equals: parsed.data.username, mode: "insensitive" }, NOT: { id: user.id } },
    select: { id: true },
  });
  if (taken) return { errors: { username: "Ce pseudo est déjà pris." } };

  try {
    await db.user.update({
      where: { id: user.id },
      data: { username: parsed.data.username, emblem: parsed.data.emblem, onboardedAt: user.onboardedAt ?? new Date() },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { errors: { username: "Ce pseudo est déjà pris." } };
    }
    throw e;
  }
  revalidatePath("/", "layout");
  // Le navigateur recharge la page suivante en entier : un /boosters visité
  // avant l'onboarding est resté en cache comme une redirection vers cet écran.
  return { ok: true, next: user.onboardedAt ? "/profil" : "/bienvenue/regles" };
}

/** Disponibilité d'un pseudo, pour l'aide sous le champ. */
export async function checkUsername(value: string): Promise<{ ok: boolean; message: string }> {
  const user = await requireUser();
  const parsed = usernameSchema.safeParse(value);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const taken = await db.user.findFirst({
    where: { username: { equals: parsed.data, mode: "insensitive" }, NOT: { id: user.id } },
    select: { id: true },
  });
  return taken ? { ok: false, message: "Ce pseudo est déjà pris." } : { ok: true, message: "Ce pseudo est disponible." };
}

// ─────────────────────────────────────────────────────────────
// Boosters
// ─────────────────────────────────────────────────────────────

export async function openBoosterAction(): Promise<{ error: string } | never> {
  const user = await requireOnboardedUser();
  let id: string;
  try {
    id = await openBooster(user.id);
  } catch (e) {
    if (e instanceof NoBoosterError) return { error: "Aucun booster en stock pour le moment." };
    throw e;
  }
  revalidatePath("/boosters");
  revalidatePath("/collection");
  redirect(`/boosters/${id}`);
}

// ─────────────────────────────────────────────────────────────
// Vente rapide des doublons
// ─────────────────────────────────────────────────────────────

const quickSellSchema = z
  .array(z.object({ personalityId: z.string().regex(/^[a-z0-9]{10,40}$/), quantity: z.number().int().min(0).max(999) }))
  .max(200);

export async function quickSellAction(items: unknown): Promise<GameActionState> {
  const user = await requireOnboardedUser();
  const parsed = quickSellSchema.safeParse(items);
  if (!parsed.success) return { message: "Sélection invalide." };
  try {
    const { total, count } = await quickSell(user.id, parsed.data);
    revalidatePath("/collection");
    return { ok: true, message: `${count} carte${count > 1 ? "s" : ""} vendue${count > 1 ? "s" : ""} pour ${total} jetons.` };
  } catch (e) {
    if (e instanceof QuickSellError) return { message: e.message };
    throw e;
  }
}
