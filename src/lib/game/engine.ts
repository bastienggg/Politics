import "server-only";
import { randomInt } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import type { Rarity } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { GAME, RARITIES } from "@/lib/game/config";

type Tx = Prisma.TransactionClient;

/** Verrouille la ligne de l'utilisateur pour sérialiser les opérations sur son stock et ses jetons. */
async function lockUser(tx: Tx, userId: string) {
  await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`;
}

// ─────────────────────────────────────────────────────────────
// Minuteur des boosters
// ─────────────────────────────────────────────────────────────

export type BoosterStatus = {
  stock: number;
  max: number;
  /** Prochain booster du minuteur (null si le stock est plein). */
  nextAt: Date | null;
};

/**
 * Attribue les boosters gagnés depuis la dernière visite (un lot de 5
 * toutes les 2 h, 5 en stock au plus). Quand le stock est plein, le minuteur s'arrête.
 */
async function grantTimerBoosters(tx: Tx, userId: string, now = new Date()): Promise<BoosterStatus> {
  const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { lastBoosterGrantAt: true } });
  let stock = await tx.booster.count({ where: { userId, openedAt: null } });
  let last = user.lastBoosterGrantAt ?? now;
  const max = GAME.maxStoredBoosters;
  const interval = GAME.boosterIntervalMs;

  if (stock >= max) {
    last = now;
  } else {
    // Chaque intervalle écoulé rapporte un lot, dans la limite du stock.
    const earned = Math.floor((now.getTime() - last.getTime()) / interval);
    const granted = Math.min(earned * GAME.boostersPerGrant, max - stock);
    if (granted > 0) {
      await tx.booster.createMany({ data: Array.from({ length: granted }, () => ({ userId, source: "TIMER" as const })) });
      stock += granted;
      last = stock >= max ? now : new Date(last.getTime() + earned * interval);
    }
  }
  if (last.getTime() !== user.lastBoosterGrantAt?.getTime()) {
    await tx.user.update({ where: { id: userId }, data: { lastBoosterGrantAt: last } });
  }
  return { stock, max, nextAt: stock >= max ? null : new Date(last.getTime() + interval) };
}

export async function syncBoosters(userId: string): Promise<BoosterStatus> {
  return db.$transaction(async (tx) => {
    await lockUser(tx, userId);
    return grantTimerBoosters(tx, userId);
  });
}

// ─────────────────────────────────────────────────────────────
// Ouverture
// ─────────────────────────────────────────────────────────────

function drawRarity(): Rarity {
  // Tirage sur 10 000 pour respecter les probabilités affichées dans les règles.
  let roll = randomInt(10_000) / 10_000;
  for (const [rarity, { probability }] of Object.entries(RARITIES) as [Rarity, { probability: number }][]) {
    if (roll < probability) return rarity;
    roll -= probability;
  }
  return "COMMUNE";
}

export class NoBoosterError extends Error {}

/** Ouvre le plus ancien booster en stock et ajoute ses 5 cartes à la collection. */
export async function openBooster(userId: string): Promise<string> {
  return db.$transaction(async (tx) => {
    await lockUser(tx, userId);
    await grantTimerBoosters(tx, userId);

    const booster = await tx.booster.findFirst({
      where: { userId, openedAt: null },
      orderBy: { grantedAt: "asc" },
      select: { id: true },
    });
    if (!booster) throw new NoBoosterError();

    const pool = await tx.personality.findMany({ select: { id: true, rarity: true } });
    const byRarity = new Map<Rarity, string[]>();
    for (const p of pool) byRarity.set(p.rarity, [...(byRarity.get(p.rarity) ?? []), p.id]);

    const owned = new Set(
      (await tx.userCard.findMany({ where: { userId, quantity: { gt: 0 } }, select: { personalityId: true } })).map(
        (c) => c.personalityId,
      ),
    );

    // Cinq personnalités différentes dans une même enveloppe.
    const picked: string[] = [];
    for (let position = 0; position < GAME.cardsPerBooster; position++) {
      let candidates: string[] = [];
      for (let attempt = 0; attempt < 10 && candidates.length === 0; attempt++) {
        candidates = (byRarity.get(drawRarity()) ?? []).filter((id) => !picked.includes(id));
      }
      if (candidates.length === 0) candidates = pool.map((p) => p.id).filter((id) => !picked.includes(id));
      picked.push(candidates[randomInt(candidates.length)]);
    }

    await tx.boosterCard.createMany({
      data: picked.map((personalityId, position) => ({
        boosterId: booster.id,
        personalityId,
        position,
        isNew: !owned.has(personalityId),
      })),
    });
    for (const personalityId of picked) {
      await tx.userCard.upsert({
        where: { userId_personalityId: { userId, personalityId } },
        create: { userId, personalityId, quantity: 1 },
        update: { quantity: { increment: 1 } },
      });
    }
    await tx.booster.update({ where: { id: booster.id }, data: { openedAt: new Date() } });
    return booster.id;
  });
}

// ─────────────────────────────────────────────────────────────
// Vente rapide des doublons
// ─────────────────────────────────────────────────────────────

export class QuickSellError extends Error {}

/** Vend des doublons au prix fixe de leur rareté. Garde toujours un exemplaire. */
export async function quickSell(userId: string, items: { personalityId: string; quantity: number }[]) {
  return db.$transaction(async (tx) => {
    await lockUser(tx, userId);
    let total = 0;
    let count = 0;
    for (const { personalityId, quantity } of items) {
      if (quantity <= 0) continue;
      const card = await tx.userCard.findUnique({
        where: { userId_personalityId: { userId, personalityId } },
        select: { quantity: true, personality: { select: { rarity: true } } },
      });
      if (!card || card.quantity - 1 < quantity) throw new QuickSellError("Tu n’as pas autant de doublons.");
      await tx.userCard.update({
        where: { userId_personalityId: { userId, personalityId } },
        data: { quantity: { decrement: quantity } },
      });
      total += RARITIES[card.personality.rarity].quickSellPrice * quantity;
      count += quantity;
    }
    if (count === 0) throw new QuickSellError("Choisis au moins une carte.");
    await tx.user.update({ where: { id: userId }, data: { tokens: { increment: total } } });
    await tx.tokenTransaction.create({
      data: { userId, type: "QUICK_SELL", amount: total, label: `Vente rapide de ${count} carte${count > 1 ? "s" : ""}` },
    });
    return { total, count };
  });
}

// ─────────────────────────────────────────────────────────────
// Bonus de connexion quotidien
// ─────────────────────────────────────────────────────────────

/** Jour calendaire à Paris, au format AAAA-MM-JJ. */
const parisDay = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

export type DailyStatus = { streak: number; tomorrowReward: number; grantedToday: number | null };

const rewardFor = (streak: number) => GAME.dailyLoginRewards[Math.min(streak, GAME.dailyLoginRewards.length) - 1];

/** Crédite le bonus du jour s'il n'a pas encore été versé et renvoie la série en cours. */
export async function claimDailyReward(userId: string, now = new Date()): Promise<DailyStatus> {
  return db.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const user = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: { loginStreak: true, lastDailyRewardAt: true },
    });
    const today = parisDay(now);
    if (user.lastDailyRewardAt && parisDay(user.lastDailyRewardAt) === today) {
      return { streak: user.loginStreak, tomorrowReward: rewardFor(user.loginStreak + 1), grantedToday: null };
    }
    const yesterday = parisDay(new Date(now.getTime() - 24 * 60 * 60 * 1000));
    const continues = user.lastDailyRewardAt && parisDay(user.lastDailyRewardAt) === yesterday;
    const streak = continues ? user.loginStreak + 1 : 1;
    const amount = rewardFor(streak);
    await tx.user.update({
      where: { id: userId },
      data: { loginStreak: streak, lastDailyRewardAt: now, tokens: { increment: amount } },
    });
    await tx.tokenTransaction.create({
      data: { userId, type: "DAILY_LOGIN", amount, label: `Connexion quotidienne, jour ${streak}` },
    });
    return { streak, tomorrowReward: rewardFor(streak + 1), grantedToday: amount };
  });
}
