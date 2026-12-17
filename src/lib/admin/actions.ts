"use server";

import { revalidatePath, updateTag } from "next/cache";
import { CATALOGUE_TAG } from "@/lib/game/cards";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { Rarity } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";
import {
  banSchema,
  idSchema,
  personalityFromFormData,
  personalitySchema,
  roleSchema,
  slugify,
  tokenAdjustSchema,
} from "@/lib/admin/schemas";

export type ActionState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
};

const isUniqueError = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
const isFkError = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && (e.code === "P2003" || e.code === "P2014");

// ─────────────────────────────────────────────────────────────
// Cartes (personnalités)
// ─────────────────────────────────────────────────────────────

export async function savePersonality(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();

  const idRaw = form.get("id");
  const id = idRaw ? idSchema.safeParse(idRaw) : null;
  if (id && !id.success) return { message: "Identifiant invalide." };

  const parsed = personalitySchema.safeParse(personalityFromFormData(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Vérifie les champs en rouge." };

  const { career, slug, ...data } = parsed.data;
  const values = { ...data, slug: slug ?? slugify(data.name) };
  const steps = career.map((s, position) => ({ ...s, position }));

  try {
    if (id?.success) {
      await db.$transaction([
        db.careerStep.deleteMany({ where: { personalityId: id.data } }),
        db.personality.update({
          where: { id: id.data },
          data: { ...values, career: { create: steps } },
        }),
      ]);
    } else {
      const created = await db.personality.create({
        data: { ...values, career: { create: steps } },
      });
      updateTag(CATALOGUE_TAG);
  revalidatePath("/admin/cartes");
      redirect(`/admin/cartes/${created.id}?cree=1`);
    }
  } catch (e) {
    if (isUniqueError(e)) return { errors: { slug: "Ce slug ou cet identifiant Wikidata existe déjà." } };
    throw e;
  }

  updateTag(CATALOGUE_TAG);
  revalidatePath("/admin/cartes");
  return { ok: true, message: "Carte enregistrée." };
}

export async function setPersonalityRarity(form: FormData) {
  await requireAdmin();
  const parsed = z.object({ id: idSchema, rarity: z.enum(Rarity) }).safeParse({
    id: form.get("id"),
    rarity: form.get("rarity"),
  });
  if (!parsed.success) return;
  await db.personality.update({ where: { id: parsed.data.id }, data: { rarity: parsed.data.rarity } });
  updateTag(CATALOGUE_TAG);
  revalidatePath("/admin/cartes");
}

export async function deletePersonality(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = idSchema.safeParse(form.get("id"));
  if (!id.success) return { message: "Identifiant invalide." };
  try {
    await db.personality.delete({ where: { id: id.data } });
  } catch (e) {
    if (isFkError(e)) {
      return { message: "Impossible : des joueurs possèdent déjà cette carte ou l’ont mise en vente." };
    }
    throw e;
  }
  updateTag(CATALOGUE_TAG);
  revalidatePath("/admin/cartes");
  redirect("/admin/cartes");
}

// ─────────────────────────────────────────────────────────────
// Utilisateurs
// ─────────────────────────────────────────────────────────────

export async function adjustTokens(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = tokenAdjustSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { userId, amount, reason } = parsed.data;

  try {
    await db.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: userId },
        data: { tokens: { increment: amount } },
        select: { tokens: true },
      });
      if (user.tokens < 0) throw new Error("NEGATIVE_BALANCE");
      await tx.tokenTransaction.create({
        data: { userId, type: "ADMIN", amount, label: `Ajustement admin (${admin.email}) : ${reason}` },
      });
    });
  } catch (e) {
    if (e instanceof Error && e.message === "NEGATIVE_BALANCE") {
      return { errors: { amount: "Le solde ne peut pas devenir négatif." } };
    }
    throw e;
  }
  revalidatePath(`/admin/utilisateurs/${userId}`);
  return { ok: true, message: `${amount > 0 ? "+" : ""}${amount} jetons appliqués.` };
}

export async function setUserRole(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = roleSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: "Rôle invalide." };
  if (parsed.data.userId === admin.id) return { message: "Tu ne peux pas modifier ton propre rôle." };

  await db.user.update({ where: { id: parsed.data.userId }, data: { role: parsed.data.role } });
  revalidatePath(`/admin/utilisateurs/${parsed.data.userId}`);
  return { ok: true, message: parsed.data.role === "admin" ? "Compte promu administrateur." : "Droits admin retirés." };
}

export async function banUser(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = banSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { userId, reason, days } = parsed.data;
  if (userId === admin.id) return { message: "Tu ne peux pas te suspendre toi-même." };

  await db.$transaction([
    db.user.update({
      where: { id: userId },
      data: {
        banned: true,
        banReason: reason,
        banExpires: days ? new Date(Date.now() + days * 86_400_000) : null,
      },
    }),
    // Déconnecte immédiatement le compte sur tous ses appareils.
    db.session.deleteMany({ where: { userId } }),
  ]);
  revalidatePath(`/admin/utilisateurs/${userId}`);
  return { ok: true, message: "Compte suspendu." };
}

export async function unbanUser(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = idSchema.safeParse(form.get("userId"));
  if (!id.success) return { message: "Identifiant invalide." };
  await db.user.update({
    where: { id: id.data },
    data: { banned: false, banReason: null, banExpires: null },
  });
  revalidatePath(`/admin/utilisateurs/${id.data}`);
  return { ok: true, message: "Suspension levée." };
}

export async function deleteUser(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = idSchema.safeParse(form.get("userId"));
  if (!id.success) return { message: "Identifiant invalide." };
  if (id.data === admin.id) return { message: "Tu ne peux pas supprimer ton propre compte ici." };
  if (form.get("confirm") !== "SUPPRIMER") return { errors: { confirm: "Tape SUPPRIMER pour confirmer." } };

  await db.user.delete({ where: { id: id.data } });
  revalidatePath("/admin/utilisateurs");
  redirect("/admin/utilisateurs");
}
