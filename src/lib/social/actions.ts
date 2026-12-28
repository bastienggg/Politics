"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { isPushEndpoint } from "@/lib/push-endpoint";
import { requireOnboardedUser } from "@/lib/session";
import { acceptFriend, FriendError, removeFriendship, requestFriend } from "./friends";
import { setShowcase, SHOWCASE_SIZE } from "./showcase";

export type SocialState = { ok?: boolean; message?: string; status?: "sent" | "friends" | "none"; id?: string };

const idSchema = z.string().min(1).max(40);

function refreshSocial(username?: string | null) {
  revalidatePath("/amis");
  revalidatePath("/profil");
  if (username) revalidatePath(`/joueurs/${encodeURIComponent(username)}`);
}

// ─────────────────────────────────────────────────────────────
// Amis
// ─────────────────────────────────────────────────────────────

export async function requestFriendAction(targetId: string): Promise<SocialState> {
  const user = await requireOnboardedUser();
  if (!idSchema.safeParse(targetId).success) return { message: "Joueur introuvable." };
  try {
    const r = await requestFriend(user.id, targetId);
    const target = await db.user.findUnique({ where: { id: targetId }, select: { username: true } });
    refreshSocial(target?.username);
    return { ok: true, status: r.status, id: r.id, message: r.status === "friends" ? "Vous êtes amis !" : "Demande envoyée" };
  } catch (e) {
    if (e instanceof FriendError) return { message: e.message };
    throw e;
  }
}

export async function acceptFriendAction(friendshipId: string): Promise<SocialState> {
  const user = await requireOnboardedUser();
  if (!idSchema.safeParse(friendshipId).success) return { message: "Demande introuvable." };
  try {
    await acceptFriend(user.id, friendshipId);
  } catch (e) {
    if (e instanceof FriendError) return { message: e.message };
    throw e;
  }
  refreshSocial();
  return { ok: true, status: "friends", message: "Vous êtes amis !" };
}

/** Refuser une demande, l'annuler ou retirer un ami. */
export async function removeFriendAction(friendshipId: string): Promise<SocialState> {
  const user = await requireOnboardedUser();
  if (!idSchema.safeParse(friendshipId).success) return { message: "Introuvable." };
  await removeFriendship(user.id, friendshipId);
  refreshSocial();
  return { ok: true, status: "none" };
}

// ─────────────────────────────────────────────────────────────
// Vitrine
// ─────────────────────────────────────────────────────────────

export async function saveShowcaseAction(ids: unknown): Promise<SocialState> {
  const user = await requireOnboardedUser();
  const parsed = z.array(idSchema).max(SHOWCASE_SIZE).safeParse(ids);
  if (!parsed.success) return { message: `Choisis au plus ${SHOWCASE_SIZE} cartes.` };
  const n = await setShowcase(user.id, parsed.data);
  refreshSocial(user.username);
  return { ok: true, message: n ? "Vitrine enregistrée" : "Vitrine vidée" };
}

// ─────────────────────────────────────────────────────────────
// Notifications push et préférences
// ─────────────────────────────────────────────────────────────

const subscriptionSchema = z.object({
  endpoint: z.string().max(1000).refine(isPushEndpoint),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

export async function savePushSubscriptionAction(sub: unknown): Promise<SocialState> {
  const user = await requireOnboardedUser();
  const parsed = subscriptionSchema.safeParse(sub);
  if (!parsed.success) return { message: "Abonnement invalide." };
  const { endpoint, keys } = parsed.data;
  const count = await db.pushSubscription.count({ where: { userId: user.id } });
  if (count >= 10) {
    // Garde les 9 plus récents : un joueur change rarement d'appareil.
    const old = await db.pushSubscription.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" }, take: count - 9, select: { id: true } });
    await db.pushSubscription.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });
  }
  await db.pushSubscription.upsert({
    where: { endpoint },
    create: { userId: user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth },
    update: { userId: user.id, p256dh: keys.p256dh, auth: keys.auth },
  });
  return { ok: true };
}

export async function deletePushSubscriptionAction(endpoint: unknown): Promise<SocialState> {
  const user = await requireOnboardedUser();
  if (typeof endpoint !== "string" || endpoint.length > 1000) return { message: "Abonnement invalide." };
  await db.pushSubscription.deleteMany({ where: { userId: user.id, endpoint } });
  return { ok: true };
}

const prefSchema = z.enum(["notifyBoosterReady", "notifySales", "notifyFriends", "notifyWishlist"]);

export async function setNotificationPrefAction(key: unknown, value: unknown): Promise<SocialState> {
  const user = await requireOnboardedUser();
  const k = prefSchema.safeParse(key);
  if (!k.success || typeof value !== "boolean") return { message: "Réglage inconnu." };
  await db.user.update({ where: { id: user.id }, data: { [k.data]: value } });
  revalidatePath("/profil/reglages");
  return { ok: true };
}
