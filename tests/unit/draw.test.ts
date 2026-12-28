import { describe, expect, it } from "vitest";
import type { BoosterKind, CardSet, Country, Rarity } from "@/generated/prisma/enums";
import { BOOSTERS, RARITIES } from "@/lib/game/config";
import { type Drawable, drawBooster } from "@/lib/game/draw";
import { NEWS, shouldShowNews } from "@/lib/game/news";

/** Générateur déterministe (mulberry32) : les tests statistiques donnent toujours le même résultat. */
function rng(seed: number) {
  return (max: number) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * max);
  };
}

const make = (set: CardSet, country: Country, counts: Partial<Record<Rarity, number>>): Drawable[] =>
  (Object.entries(counts) as [Rarity, number][]).flatMap(([rarity, n]) =>
    Array.from({ length: n }, (_, i) => ({ id: `${set}-${country}-${rarity}-${i}`, rarity, country, set })),
  );

const catalogue = [
  ...make("FIGURES", "FRANCE", { COMMUNE: 60, RARE: 36, EPIQUE: 16, LEGENDAIRE: 8 }),
  ...make("FIGURES", "ESPAGNE", { COMMUNE: 3, RARE: 2 }),
  ...make("FIGURES", "ITALIE", { COMMUNE: 2, RARE: 2, EPIQUE: 1 }),
  ...make("FIGURES", "ALLEMAGNE", { RARE: 3, EPIQUE: 1, LEGENDAIRE: 1 }),
  ...make("FIGURES", "ETATS_UNIS", { EPIQUE: 4, LEGENDAIRE: 2 }),
  ...make("DEPUTES", "FRANCE", { COMMUNE: 400, RARE: 130, EPIQUE: 30 }),
  ...make("MAIRES", "FRANCE", { COMMUNE: 70, RARE: 40, EPIQUE: 15 }),
];
const byId = new Map(catalogue.map((c) => [c.id, c]));

function open(kind: BoosterKind, times: number) {
  const r = rng(42);
  return Array.from({ length: times }, () => drawBooster(kind, catalogue, r).map((id) => byId.get(id)!));
}

describe("drawBooster", () => {
  for (const kind of Object.keys(BOOSTERS) as BoosterKind[]) {
    it(`${kind} : cinq cartes différentes, conformes à l'annonce`, () => {
      const { country } = BOOSTERS[kind];
      for (const cards of open(kind, 300)) {
        expect(new Set(cards.map((c) => c.id)).size).toBe(5);
        const figures = cards.filter((c) => c.set === "FIGURES");
        if (kind === "ASSEMBLEE") expect(cards.every((c) => c.set === "DEPUTES")).toBe(true);
        else if (kind === "MAIRIES") expect(cards.every((c) => c.set === "MAIRES")).toBe(true);
        else expect(figures).toHaveLength(4);
        if (country) expect(figures.some((c) => c.country === country)).toBe(true);
        if (kind === "FRANCE") expect(figures.every((c) => c.country === "FRANCE")).toBe(true);
      }
    });
  }

  it("respecte les probabilités de rareté sur les figures", () => {
    const drawn = open("CLASSIQUE", 8000).flat().filter((c) => c.set === "FIGURES");
    for (const [rarity, { probability }] of Object.entries(RARITIES)) {
      const share = drawn.filter((c) => c.rarity === rarity).length / drawn.length;
      expect(Math.abs(share - probability)).toBeLessThan(0.012);
    }
  });

  it("une petite série sans Commune ne rend pas la Légendaire plus fréquente", () => {
    const first = open("ETATS_UNIS", 8000).map((cards) => cards[0]);
    expect(first.filter((c) => c.rarity === "LEGENDAIRE").length / first.length).toBeLessThan(0.03);
  });

  it("se rabat sur tout le catalogue quand une série est vide", () => {
    const small = catalogue.filter((c) => c.set === "FIGURES");
    expect(drawBooster("ASSEMBLEE", small, rng(1))).toHaveLength(5);
  });
});

describe("shouldShowNews", () => {
  const before = new Date(NEWS.publishedAt.getTime() - 1000);
  it("se montre aux anciens joueurs qui ne l'ont pas fermée", () => {
    expect(shouldShowNews({ seenNews: null, createdAt: before })).toBe(true);
    expect(shouldShowNews({ seenNews: "ancienne", createdAt: before })).toBe(true);
  });
  it("ne revient jamais après fermeture", () => {
    expect(shouldShowNews({ seenNews: NEWS.id, createdAt: before })).toBe(false);
  });
  it("épargne les comptes créés après la mise à jour", () => {
    expect(shouldShowNews({ seenNews: null, createdAt: NEWS.publishedAt })).toBe(false);
  });
});
