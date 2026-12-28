import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { GAME, RARITIES } from "@/lib/game/config";
import { alertWishlists } from "@/lib/game/wishlist";
import { sendPush } from "@/lib/push";

type Tx = Prisma.TransactionClient;

const DAY = 24 * 60 * 60 * 1000;

/** Bornes de prix d'une annonce, en jetons. */
export const PRICE_MIN = 1;
export const PRICE_MAX = 100_000;
/** Annonces actives par joueur au plus. */
export const MAX_ACTIVE_LISTINGS = 20;

export const marketFee = (price: number) => Math.max(1, Math.round(price * GAME.marketFeeRate));

export class MarketError extends Error {}

/** Verrouille des joueurs, toujours dans le même ordre pour éviter les interblocages. */
async function lockUsers(tx: Tx, ids: string[]) {
  for (const id of [...new Set(ids)].sort()) {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${id} FOR UPDATE`;
  }
}

/** Rend une carte à son propriétaire (annonce retirée ou expirée). */
async function giveCard(tx: Tx, userId: string, personalityId: string) {
  await tx.userCard.upsert({
    where: { userId_personalityId: { userId, personalityId } },
    create: { userId, personalityId, quantity: 1 },
    update: { quantity: { increment: 1 } },
  });
}

// ─────────────────────────────────────────────────────────────
// Mise en vente
// ─────────────────────────────────────────────────────────────

/**
 * Met une carte en vente. La carte quitte la collection pendant l'annonce
 * (elle est rendue si l'annonce est retirée ou expire).
 */
export async function createListing(userId: string, personalityId: string, price: number, days: number) {
  if (!Number.isInteger(price) || price < PRICE_MIN || price > PRICE_MAX) throw new MarketError("Prix invalide.");
  if (!(GAME.listingDurationsDays as readonly number[]).includes(days)) throw new MarketError("Durée invalide.");
  const listing = await db.$transaction(async (tx) => {
    await lockUsers(tx, [userId]);
    const active = await tx.listing.count({ where: { sellerId: userId, status: "ACTIVE" } });
    if (active >= MAX_ACTIVE_LISTINGS) throw new MarketError(`Tu as déjà ${MAX_ACTIVE_LISTINGS} annonces en cours.`);
    const card = await tx.userCard.findUnique({
      where: { userId_personalityId: { userId, personalityId } },
      select: { quantity: true },
    });
    if (!card || card.quantity < 1) throw new MarketError("Tu n’as pas cette carte.");
    await tx.userCard.update({
      where: { userId_personalityId: { userId, personalityId } },
      data: { quantity: { decrement: 1 } },
    });
    return tx.listing.create({
      data: { sellerId: userId, personalityId, price, fee: marketFee(price), expiresAt: new Date(Date.now() + days * DAY) },
      select: { id: true },
    });
  });
  await alertWishlists(userId, personalityId, price);
  return listing;
}

/** Retire une annonce active : la carte revient au vendeur. */
export async function cancelListing(userId: string, listingId: string) {
  return db.$transaction(async (tx) => {
    const [listing] = await tx.$queryRaw<{ sellerId: string; personalityId: string; status: string }[]>`
      SELECT "sellerId", "personalityId", status FROM "Listing" WHERE id = ${listingId} FOR UPDATE`;
    if (!listing || listing.sellerId !== userId) throw new MarketError("Annonce introuvable.");
    if (listing.status !== "ACTIVE") throw new MarketError("Cette annonce n’est plus en cours.");
    await lockUsers(tx, [userId]);
    await tx.listing.update({ where: { id: listingId }, data: { status: "CANCELLED", closedAt: new Date() } });
    await giveCard(tx, userId, listing.personalityId);
  });
}

// ─────────────────────────────────────────────────────────────
// Achat
// ─────────────────────────────────────────────────────────────

export class InsufficientTokensError extends MarketError {
  constructor(public missing: number) {
    super("Solde insuffisant.");
  }
}

/** Achète une annonce : jetons du vendeur (moins les frais), carte à l'acheteur. */
export async function buyListing(buyerId: string, listingId: string) {
  const result = await db.$transaction(async (tx) => {
    const [listing] = await tx.$queryRaw<
      { sellerId: string; personalityId: string; status: string; price: number; fee: number; expiresAt: Date }[]
    >`SELECT "sellerId", "personalityId", status, price, fee, "expiresAt" FROM "Listing" WHERE id = ${listingId} FOR UPDATE`;
    if (!listing || listing.status !== "ACTIVE" || listing.expiresAt <= new Date()) {
      throw new MarketError("Cette annonce n’est plus disponible.");
    }
    if (listing.sellerId === buyerId) throw new MarketError("Tu ne peux pas acheter ta propre annonce.");
    await lockUsers(tx, [buyerId, listing.sellerId]);

    const buyer = await tx.user.findUniqueOrThrow({ where: { id: buyerId }, select: { tokens: true, username: true } });
    if (buyer.tokens < listing.price) throw new InsufficientTokensError(listing.price - buyer.tokens);

    const personality = await tx.personality.findUniqueOrThrow({
      where: { id: listing.personalityId },
      select: { name: true, slug: true },
    });
    const earned = listing.price - listing.fee;
    const now = new Date();

    await tx.listing.update({
      where: { id: listingId },
      data: { status: "SOLD", buyerId, soldAt: now, closedAt: now },
    });
    await tx.user.update({ where: { id: buyerId }, data: { tokens: { decrement: listing.price } } });
    await tx.user.update({ where: { id: listing.sellerId }, data: { tokens: { increment: earned } } });
    await giveCard(tx, buyerId, listing.personalityId);
    await tx.wishlistItem.deleteMany({ where: { userId: buyerId, personalityId: listing.personalityId } });
    await tx.tokenTransaction.createMany({
      data: [
        { userId: buyerId, type: "MARKET_PURCHASE", amount: -listing.price, label: `Achat de ${personality.name}`, listingId },
        { userId: listing.sellerId, type: "MARKET_SALE", amount: earned, label: `Vente de ${personality.name}`, listingId },
      ],
    });
    await tx.notification.create({
      data: {
        userId: listing.sellerId,
        type: "LISTING_SOLD",
        title: `Ta carte ${personality.name} est vendue`,
        body: `${buyer.username ?? "Un joueur"} l’a achetée. Tu reçois ${earned} jetons.`,
        href: "/marche?onglet=ventes",
      },
    });
    return {
      slug: personality.slug,
      tokensLeft: buyer.tokens - listing.price,
      push: { sellerId: listing.sellerId, title: `Ta carte ${personality.name} est vendue`, earned },
    };
  });
  await sendPush(result.push.sellerId, "ventes", {
    title: result.push.title,
    body: `+${result.push.earned} jetons`,
    href: "/marche?onglet=ventes",
  });
  return { slug: result.slug, tokensLeft: result.tokensLeft };
}

// ─────────────────────────────────────────────────────────────
// Expiration
// ─────────────────────────────────────────────────────────────

/** Clôt les annonces arrivées à échéance et rend les cartes. Appelé à l'affichage du marché. */
export async function settleExpiredListings(now = new Date()) {
  const due = await db.listing.findMany({
    where: { status: "ACTIVE", expiresAt: { lte: now } },
    select: { id: true },
    take: 200,
  });
  for (const { id } of due) {
    const expired = await db.$transaction(async (tx) => {
      const [listing] = await tx.$queryRaw<{ sellerId: string; personalityId: string; status: string }[]>`
        SELECT "sellerId", "personalityId", status FROM "Listing" WHERE id = ${id} FOR UPDATE SKIP LOCKED`;
      if (!listing || listing.status !== "ACTIVE") return;
      await lockUsers(tx, [listing.sellerId]);
      await tx.listing.update({ where: { id }, data: { status: "EXPIRED", closedAt: now } });
      await giveCard(tx, listing.sellerId, listing.personalityId);
      const p = await tx.personality.findUniqueOrThrow({ where: { id: listing.personalityId }, select: { name: true } });
      await tx.notification.create({
        data: {
          userId: listing.sellerId,
          type: "LISTING_EXPIRED",
          title: `Annonce expirée : ${p.name}`,
          body: "Personne ne l’a achetée. La carte est revenue dans ta collection.",
          href: "/marche?onglet=ventes",
        },
      });
      return { sellerId: listing.sellerId, name: p.name };
    });
    if (expired) {
      await sendPush(expired.sellerId, "ventes", {
        title: `Annonce expirée : ${expired.name}`,
        body: "La carte est revenue dans ta collection.",
        href: "/marche?onglet=ventes",
      });
    }
  }
}

// ─────────────────────────────────────────────────────────────
// Lecture
// ─────────────────────────────────────────────────────────────

/** Meilleure offre et nombre d'offres par carte, hors annonces du joueur. */
export async function getOffers(userId: string) {
  const rows = await db.listing.groupBy({
    by: ["personalityId"],
    where: { status: "ACTIVE", expiresAt: { gt: new Date() }, sellerId: { not: userId } },
    _min: { price: true },
    _max: { createdAt: true },
    _count: { _all: true },
  });
  return rows.map((r) => ({
    personalityId: r.personalityId,
    price: r._min.price ?? 0,
    count: r._count._all,
    latest: r._max.createdAt ?? new Date(0),
  }));
}

/** Prix de vente sur 7 jours : moyenne (cote), plus bas, plus haut et moyenne par jour. */
export async function getPriceStats(personalityId: string, rarity: keyof typeof RARITIES) {
  const since = new Date(Date.now() - 7 * DAY);
  const sales = await db.listing.findMany({
    where: { personalityId, status: "SOLD", soldAt: { gte: since } },
    select: { price: true, soldAt: true },
    orderBy: { soldAt: "asc" },
  });
  const base = RARITIES[rarity].quickSellPrice;
  if (sales.length === 0) {
    // Pas de vente récente : repères tirés de la vente rapide.
    return { sales: 0, average: base * 2, low: base, high: base * 4, daily: [] as { day: string; price: number }[] };
  }
  const prices = sales.map((s) => s.price);
  const byDay = new Map<string, number[]>();
  for (const s of sales) {
    const day = s.soldAt!.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
    byDay.set(day, [...(byDay.get(day) ?? []), s.price]);
  }
  return {
    sales: sales.length,
    average: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
    low: Math.min(...prices),
    high: Math.max(...prices),
    daily: [...byDay].map(([day, p]) => ({ day, price: Math.round(p.reduce((a, b) => a + b, 0) / p.length) })),
  };
}
