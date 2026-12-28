"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { BoosterKind } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { EMBLEM_IDS } from "@/lib/game/config";
import { NEWS } from "@/lib/game/news";
import { setWished, WishlistError } from "@/lib/game/wishlist";
import { NoBoosterError, openBooster, quickSell, QuickSellError } from "@/lib/game/engine";
import { buyListing, cancelListing, createListing, InsufficientTokensError, MarketError, PRICE_MAX, PRICE_MIN } from "@/lib/game/market";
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

export async function openBoosterAction(kind: unknown = "CLASSIQUE"): Promise<{ error: string } | never> {
  const user = await requireOnboardedUser();
  const chosen = z.enum(BoosterKind).safeParse(kind);
  if (!chosen.success) return { error: "Ce booster n’existe pas." };
  let id: string;
  try {
    id = await openBooster(user.id, chosen.data);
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
  .max(2000);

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

// ─────────────────────────────────────────────────────────────
// Marché entre joueurs
// ─────────────────────────────────────────────────────────────

const idSchema = z.string().regex(/^[a-z0-9]{10,40}$/);

const listingSchema = z.object({
  personalityId: idSchema,
  price: z.coerce.number().int().min(PRICE_MIN, "Prix trop bas.").max(PRICE_MAX, "Prix trop élevé."),
  days: z.coerce.number().int(),
});

export async function createListingAction(_prev: GameActionState, form: FormData): Promise<GameActionState> {
  const user = await requireOnboardedUser();
  const parsed = listingSchema.safeParse({ personalityId: form.get("personalityId"), price: form.get("price"), days: form.get("days") });
  if (!parsed.success) return { message: parsed.error.issues[0].message };
  try {
    await createListing(user.id, parsed.data.personalityId, parsed.data.price, parsed.data.days);
  } catch (e) {
    if (e instanceof MarketError) return { message: e.message };
    throw e;
  }
  revalidatePath("/marche");
  revalidatePath("/collection");
  redirect(`/marche?onglet=ventes&nouvelle=${parsed.data.personalityId}`);
}

export async function cancelListingAction(listingId: string): Promise<GameActionState> {
  const user = await requireOnboardedUser();
  if (!idSchema.safeParse(listingId).success) return { message: "Annonce introuvable." };
  try {
    await cancelListing(user.id, listingId);
  } catch (e) {
    if (e instanceof MarketError) return { message: e.message };
    throw e;
  }
  revalidatePath("/marche");
  revalidatePath("/collection");
  return { ok: true, message: "Annonce retirée, la carte est revenue dans ta collection." };
}

export type BuyState = { error?: string; missing?: number };

export async function buyListingAction(listingId: string): Promise<BuyState> {
  const user = await requireOnboardedUser();
  if (!idSchema.safeParse(listingId).success) return { error: "Annonce introuvable." };
  try {
    await buyListing(user.id, listingId);
  } catch (e) {
    if (e instanceof InsufficientTokensError) return { missing: e.missing };
    if (e instanceof MarketError) return { error: e.message };
    throw e;
  }
  revalidatePath("/marche");
  revalidatePath("/collection");
  redirect(`/achat/${listingId}`);
}

// ─────────────────────────────────────────────────────────────
// Wishlist et nouveautés
// ─────────────────────────────────────────────────────────────

export async function setWishedAction(personalityId: unknown, wished: unknown): Promise<GameActionState> {
  const user = await requireOnboardedUser();
  const id = idSchema.safeParse(personalityId);
  if (!id.success || typeof wished !== "boolean") return { message: "Carte introuvable." };
  try {
    await setWished(user.id, id.data, wished);
  } catch (e) {
    if (e instanceof WishlistError) return { message: e.message };
    throw e;
  }
  revalidatePath("/collection", "layout");
  return { ok: true };
}

/** Le joueur a fermé l'annonce de nouveautés : elle ne reviendra plus. */
export async function dismissNewsAction() {
  const user = await requireUser();
  await db.user.update({ where: { id: user.id }, data: { seenNews: NEWS.id } });
}
