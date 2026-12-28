import { describe, expect, it } from "vitest";
import { type FilterableCard, type Filters, filtersToQuery, matches } from "@/lib/game/filters";

const none: Filters = { serie: "FIGURES", vue: "toutes", bord: [], rarete: [], epoque: [], pays: [], doublons: false };
const card = (over: Partial<FilterableCard> = {}): FilterableCard => ({
  side: "GAUCHE",
  rarity: "RARE",
  era: "CINQUIEME_REPUBLIQUE",
  country: "FRANCE",
  quantity: 1,
  ...over,
});

describe("matches", () => {
  it("laisse tout passer sans filtre", () => {
    expect(matches(none, card({ quantity: 0 }))).toBe(true);
  });
  it("sépare obtenues et manquantes", () => {
    expect(matches({ ...none, vue: "obtenues" }, card({ quantity: 0 }))).toBe(false);
    expect(matches({ ...none, vue: "manquantes" }, card({ quantity: 0 }))).toBe(true);
    expect(matches({ ...none, vue: "manquantes" }, card())).toBe(false);
  });
  it("combine les groupes (ET) et les valeurs d'un groupe (OU)", () => {
    const f: Filters = { ...none, bord: ["GAUCHE", "DROITE"], pays: ["ETATS_UNIS"] };
    expect(matches(f, card({ country: "ETATS_UNIS" }))).toBe(true);
    expect(matches(f, card({ country: "FRANCE" }))).toBe(false);
    expect(matches(f, card({ side: "CENTRE", country: "ETATS_UNIS" }))).toBe(false);
  });
  it("filtre rareté, époque et doublons", () => {
    expect(matches({ ...none, rarete: ["LEGENDAIRE"] }, card())).toBe(false);
    expect(matches({ ...none, epoque: ["REVOLUTION"] }, card())).toBe(false);
    expect(matches({ ...none, doublons: true }, card({ quantity: 1 }))).toBe(false);
    expect(matches({ ...none, doublons: true }, card({ quantity: 3 }))).toBe(true);
  });
});

describe("filtersToQuery", () => {
  it("renvoie /collection sans filtre", () => {
    expect(filtersToQuery(none)).toBe("/collection");
  });
  it("encode tous les filtres dans l'URL", () => {
    const q = filtersToQuery({ serie: "MAIRES", vue: "obtenues", bord: ["GAUCHE"], rarete: ["RARE", "EPIQUE"], epoque: [], pays: ["ITALIE"], doublons: true });
    const sp = new URL(q, "https://x").searchParams;
    expect(sp.get("serie")).toBe("maires");
    expect(sp.get("vue")).toBe("obtenues");
    expect(sp.get("rarete")).toBe("RARE,EPIQUE");
    expect(sp.get("pays")).toBe("ITALIE");
    expect(sp.get("doublons")).toBe("1");
    expect(sp.has("epoque")).toBe(false);
  });
});
