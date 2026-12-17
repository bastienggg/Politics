import { describe, expect, it } from "vitest";
import { COUNTRIES, ERAS, GAME, RARITIES, SIDES } from "@/lib/game/config";
import { marketFee, PRICE_MAX, PRICE_MIN } from "@/lib/game/market";

describe("règles du jeu", () => {
  it("les probabilités de rareté font 100 %", () => {
    const total = Object.values(RARITIES).reduce((s, r) => s + r.probability, 0);
    expect(total).toBeCloseTo(1, 10);
  });
  it("plus une carte est rare, plus elle se revend cher", () => {
    const prices = (["COMMUNE", "RARE", "EPIQUE", "LEGENDAIRE"] as const).map((r) => RARITIES[r].quickSellPrice);
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);
    expect(prices[0]).toBeGreaterThan(0);
  });
  it("chaque bord, époque et pays a un libellé et un ordre unique", () => {
    for (const map of [SIDES, COUNTRIES]) {
      const orders = Object.values(map).map((v) => v.order);
      expect(new Set(orders).size).toBe(orders.length);
    }
    expect(Object.values(ERAS).every((e) => e.label && e.period)).toBe(true);
  });
  it("le minuteur donne des boosters à intervalle positif", () => {
    expect(GAME.boosterIntervalMs).toBeGreaterThan(0);
    expect(GAME.boostersPerGrant).toBeGreaterThan(0);
    expect(GAME.maxStoredBoosters).toBeGreaterThanOrEqual(GAME.boostersPerGrant);
  });
});

describe("marketFee", () => {
  it("prend au moins 1 jeton et jamais plus que le prix", () => {
    for (const price of [PRICE_MIN, 2, 10, 19, 20, 21, 99, 1000, PRICE_MAX]) {
      const fee = marketFee(price);
      expect(fee).toBeGreaterThanOrEqual(1);
      expect(fee).toBeLessThanOrEqual(price);
      expect(Number.isInteger(fee)).toBe(true);
    }
  });
  it("vaut environ 5 % du prix", () => {
    expect(marketFee(1000)).toBe(Math.round(1000 * GAME.marketFeeRate));
  });
});
