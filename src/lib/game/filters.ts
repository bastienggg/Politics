import type { CardSet, Country, Era, PoliticalSide, Rarity } from "@/generated/prisma/enums";

import { SETS } from "@/lib/game/config";

/** Filtres de la grille de la collection (écran 17), lus dans l'URL. */
export type Filters = {
  serie: CardSet;
  vue: "toutes" | "obtenues" | "manquantes";
  bord: PoliticalSide[];
  rarete: Rarity[];
  epoque: Era[];
  pays: Country[];
  doublons: boolean;
};

/** Ce qu'il faut savoir d'une carte pour la filtrer. */
export type FilterableCard = { side: PoliticalSide; rarity: Rarity; era: Era; country: Country; quantity: number };

export function matches(f: Filters, c: FilterableCard) {
  if (f.vue === "obtenues" && c.quantity === 0) return false;
  if (f.vue === "manquantes" && c.quantity > 0) return false;
  if (f.bord.length && !f.bord.includes(c.side)) return false;
  if (f.rarete.length && !f.rarete.includes(c.rarity)) return false;
  if (f.epoque.length && !f.epoque.includes(c.era)) return false;
  if (f.pays.length && !f.pays.includes(c.country)) return false;
  if (f.doublons && c.quantity < 2) return false;
  return true;
}

export function filtersToQuery(f: Filters) {
  const q = new URLSearchParams();
  if (f.serie !== "FIGURES") q.set("serie", SETS[f.serie].slug);
  if (f.vue !== "toutes") q.set("vue", f.vue);
  if (f.bord.length) q.set("bord", f.bord.join(","));
  if (f.rarete.length) q.set("rarete", f.rarete.join(","));
  if (f.epoque.length) q.set("epoque", f.epoque.join(","));
  if (f.pays.length) q.set("pays", f.pays.join(","));
  if (f.doublons) q.set("doublons", "1");
  const s = q.toString();
  return s ? `/collection?${s}` : "/collection";
}
