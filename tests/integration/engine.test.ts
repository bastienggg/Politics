import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { GAME } from "@/lib/game/config";
import { claimDailyReward, NoBoosterError, openBooster, quickSell, QuickSellError, syncBoosters } from "@/lib/game/engine";
import { giveCards, makeUser, quantityOf, resetDb, seedCatalogue, tokensOf } from "./helpers";

let catalogue: Awaited<ReturnType<typeof seedCatalogue>>;
beforeEach(async () => {
  await resetDb();
  catalogue = await seedCatalogue();
});

describe("boosters", () => {
  it("donne 5 cartes différentes et marque le booster ouvert", async () => {
    const user = await makeUser("Joueur");
    await db.booster.create({ data: { userId: user.id, source: "WELCOME" } });
    const id = await openBooster(user.id);
    const cards = await db.boosterCard.findMany({ where: { boosterId: id } });
    expect(cards).toHaveLength(GAME.cardsPerBooster);
    expect(new Set(cards.map((c) => c.personalityId)).size).toBe(GAME.cardsPerBooster);
    expect((await db.booster.findUniqueOrThrow({ where: { id } })).openedAt).not.toBeNull();
  });

  it("refuse d'ouvrir sans booster", async () => {
    const user = await makeUser("Joueur");
    await expect(openBooster(user.id)).rejects.toThrow(NoBoosterError);
  });

  it("n'ouvre pas deux fois le même booster en parallèle", async () => {
    const user = await makeUser("Joueur");
    await db.booster.create({ data: { userId: user.id } });
    const results = await Promise.allSettled([openBooster(user.id), openBooster(user.id)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await db.boosterCard.count()).toBe(GAME.cardsPerBooster);
  });

  it("le minuteur crédite un lot par intervalle, sans dépasser le stock", async () => {
    const user = await makeUser("Joueur");
    await db.user.update({ where: { id: user.id }, data: { lastBoosterGrantAt: new Date(Date.now() - 10 * GAME.boosterIntervalMs) } });
    const status = await syncBoosters(user.id);
    expect(status.stock).toBe(GAME.maxStoredBoosters);
    expect(status.nextAt).toBeNull();
    const again = await syncBoosters(user.id);
    expect(again.stock).toBe(GAME.maxStoredBoosters);
  });
});

describe("vente rapide", () => {
  it("vend les doublons et garde un exemplaire", async () => {
    const user = await makeUser("Joueur");
    const card = catalogue.find((c) => c.rarity === "RARE")!;
    await giveCards(user.id, card.id, 3);
    const { total, count } = await quickSell(user.id, [{ personalityId: card.id, quantity: 2 }]);
    expect(count).toBe(2);
    expect(await quantityOf(user.id, card.id)).toBe(1);
    expect(await tokensOf(user.id)).toBe(total);
  });

  it("refuse de vendre le dernier exemplaire", async () => {
    const user = await makeUser("Joueur");
    await giveCards(user.id, catalogue[0].id, 1);
    await expect(quickSell(user.id, [{ personalityId: catalogue[0].id, quantity: 1 }])).rejects.toThrow(QuickSellError);
  });

  it("ne compte pas deux fois une carte répétée dans la demande", async () => {
    const user = await makeUser("Joueur");
    await giveCards(user.id, catalogue[0].id, 2);
    const item = { personalityId: catalogue[0].id, quantity: 1 };
    await expect(quickSell(user.id, [item, item])).rejects.toThrow(QuickSellError);
    expect(await quantityOf(user.id, catalogue[0].id)).toBe(2);
    expect(await tokensOf(user.id)).toBe(0);
  });

  it("ignore les quantités négatives", async () => {
    const user = await makeUser("Joueur");
    await giveCards(user.id, catalogue[0].id, 2);
    await expect(quickSell(user.id, [{ personalityId: catalogue[0].id, quantity: -5 }])).rejects.toThrow("au moins une carte");
    expect(await quantityOf(user.id, catalogue[0].id)).toBe(2);
  });
});

describe("bonus quotidien", () => {
  it("se verse une fois par jour et fait progresser la série", async () => {
    const user = await makeUser("Joueur");
    const day1 = new Date("2026-12-10T10:00:00+01:00");
    const first = await claimDailyReward(user.id, day1);
    expect(first.grantedToday).toBe(GAME.dailyLoginRewards[0]);
    const same = await claimDailyReward(user.id, new Date("2026-12-10T22:00:00+01:00"));
    expect(same.grantedToday).toBeNull();
    const next = await claimDailyReward(user.id, new Date("2026-12-11T09:00:00+01:00"));
    expect(next.streak).toBe(2);
    expect(await tokensOf(user.id)).toBe(GAME.dailyLoginRewards[0] + GAME.dailyLoginRewards[1]);
  });

  it("repart à 1 après un jour manqué", async () => {
    const user = await makeUser("Joueur");
    await claimDailyReward(user.id, new Date("2026-12-10T10:00:00+01:00"));
    const r = await claimDailyReward(user.id, new Date("2026-12-12T10:00:00+01:00"));
    expect(r.streak).toBe(1);
  });
});
