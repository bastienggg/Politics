import { randomUUID } from "node:crypto";
import type { Rarity } from "@/generated/prisma/enums";
import { db } from "@/lib/db";

/** Vide toutes les tables de jeu et de comptes (base de test uniquement). */
export async function resetDb() {
  const url = process.env.DATABASE_URL ?? "";
  if (!url.includes("_test")) throw new Error("resetDb refuse de vider une base qui n'est pas de test.");
  await db.$executeRawUnsafe(`
    TRUNCATE "WishlistItem", "ShowcaseSlot", "Friendship", "PushSubscription", "Notification", "TokenTransaction",
      "Listing", "BoosterCard", "Booster", "UserCard", "CareerStep", "Personality",
      "session", "account", "verification", "user" RESTART IDENTITY CASCADE`);
}

const RARITY_COUNT: Record<Rarity, number> = { COMMUNE: 12, RARE: 6, EPIQUE: 4, LEGENDAIRE: 2 };

/** Petit catalogue de 24 personnalités couvrant toutes les raretés. */
export async function seedCatalogue() {
  const rows = (Object.entries(RARITY_COUNT) as [Rarity, number][]).flatMap(([rarity, n]) =>
    Array.from({ length: n }, (_, i) => ({
      slug: `${rarity.toLowerCase()}-${i}`,
      name: `${rarity} ${i}`,
      shortName: `${rarity[0]}${i}`,
      side: "CENTRE" as const,
      era: "CINQUIEME_REPUBLIQUE" as const,
      rarity,
    })),
  );
  await db.personality.createMany({ data: rows });
  return db.personality.findMany({ orderBy: { slug: "asc" } });
}

export async function makeUser(username: string, tokens = 0) {
  return db.user.create({
    data: {
      id: randomUUID(),
      name: username,
      email: `${username.toLowerCase()}@example.test`,
      emailVerified: true,
      username,
      emblem: "ballon",
      onboardedAt: new Date(),
      tokens,
    },
  });
}

export async function giveCards(userId: string, personalityId: string, quantity: number) {
  await db.userCard.upsert({
    where: { userId_personalityId: { userId, personalityId } },
    create: { userId, personalityId, quantity },
    update: { quantity },
  });
}

export const quantityOf = async (userId: string, personalityId: string) =>
  (await db.userCard.findUnique({ where: { userId_personalityId: { userId, personalityId } } }))?.quantity ?? 0;

export const tokensOf = async (userId: string) => (await db.user.findUniqueOrThrow({ where: { id: userId } })).tokens;
