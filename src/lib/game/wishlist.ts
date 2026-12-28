import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { GAME } from "@/lib/game/config";
import { sendPush } from "@/lib/push";

export class WishlistError extends Error {}

/** Identifiants des cartes recherchées, de la plus récente à la plus ancienne. */
export const getWishlist = cache(async (userId: string) => {
  const rows = await db.wishlistItem.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { personalityId: true },
  });
  return rows.map((r) => r.personalityId);
});

export async function setWished(userId: string, personalityId: string, wished: boolean) {
  if (!wished) {
    await db.wishlistItem.deleteMany({ where: { userId, personalityId } });
    return;
  }
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`;
    if (!(await tx.personality.findUnique({ where: { id: personalityId }, select: { id: true } }))) {
      throw new WishlistError("Carte introuvable.");
    }
    const others = await tx.wishlistItem.count({ where: { userId, NOT: { personalityId } } });
    if (others >= GAME.maxWishlist) throw new WishlistError(`Ta wishlist est pleine (${GAME.maxWishlist} cartes).`);
    await tx.wishlistItem.upsert({
      where: { userId_personalityId: { userId, personalityId } },
      create: { userId, personalityId },
      update: {},
    });
  });
}

/** Une alerte par carte et par joueur sur cette durée, même si l'annonce est retirée puis remise. */
const QUIET_MS = 6 * 60 * 60 * 1000;

/** Prévient les joueurs qui recherchent une carte tout juste mise en vente. */
export async function alertWishlists(sellerId: string, personalityId: string, price: number) {
  try {
    const card = await db.personality.findUniqueOrThrow({ where: { id: personalityId }, select: { name: true, slug: true } });
    const href = `/marche/${card.slug}`;
    const fans = await db.wishlistItem.findMany({
      where: {
        personalityId,
        userId: { not: sellerId },
        user: { notifications: { none: { type: "WISHLIST_LISTED", href, createdAt: { gt: new Date(Date.now() - QUIET_MS) } } } },
      },
      select: { userId: true },
      take: 500,
    });
    if (fans.length === 0) return;
    const title = `${card.name} est au marché`;
    const body = `Une carte de ta wishlist est en vente à ${price} jeton${price > 1 ? "s" : ""}.`;
    await db.notification.createMany({
      data: fans.map(({ userId }) => ({ userId, type: "WISHLIST_LISTED" as const, title, body, href })),
    });
    await Promise.all(fans.map(({ userId }) => sendPush(userId, "souhaits", { title, body, href, tag: `souhait-${card.slug}` })));
  } catch (e) {
    // L'annonce est déjà publiée : une alerte ratée ne doit pas la faire échouer.
    console.error("[wishlist]", e);
  }
}
