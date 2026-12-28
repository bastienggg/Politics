import type { BoosterKind, CardSet, Country, Rarity } from "@/generated/prisma/enums";
import { BOOSTERS, GAME, RARITIES } from "@/lib/game/config";

/** Ce qu'il faut savoir d'une carte pour la tirer. */
export type Drawable = { id: string; rarity: Rarity; country: Country; set: CardSet };

/** Entier aléatoire dans [0, max[ : `randomInt` de Node sur le serveur, remplaçable en test. */
export type Rng = (max: number) => number;

const ORDER: Rarity[] = ["COMMUNE", "RARE", "EPIQUE", "LEGENDAIRE"];

export function drawRarity(rng: Rng): Rarity {
  // Tirage sur 10 000 pour respecter les probabilités affichées dans les règles.
  let roll = rng(10_000) / 10_000;
  for (const [rarity, { probability }] of Object.entries(RARITIES) as [Rarity, { probability: number }][]) {
    if (roll < probability) return rarity;
    roll -= probability;
  }
  return "COMMUNE";
}

/**
 * Quand la rareté tirée n'existe pas dans le groupe, on prend la plus proche
 * en dessous, sinon la plus proche au-dessus : une petite série ne rend donc
 * jamais les Légendaires plus fréquentes qu'annoncé tant qu'elle a mieux à offrir.
 */
function nearest(pool: Drawable[], rarity: Rarity): Drawable[] {
  const i = ORDER.indexOf(rarity);
  for (const r of [...ORDER.slice(0, i + 1).reverse(), ...ORDER.slice(i + 1)]) {
    const found = pool.filter((c) => c.rarity === r);
    if (found.length) return found;
  }
  return [];
}

type Slot = (c: Drawable) => boolean;
const figures: Slot = (c) => c.set === "FIGURES";
const elected: Slot = (c) => c.set !== "FIGURES";

/** Groupe où piocher chacune des cinq cartes, selon le type de booster. */
function slots(kind: BoosterKind): Slot[] {
  if (kind === "ASSEMBLEE") return Array<Slot>(GAME.cardsPerBooster).fill((c) => c.set === "DEPUTES");
  if (kind === "MAIRIES") return Array<Slot>(GAME.cardsPerBooster).fill((c) => c.set === "MAIRES");
  const country = BOOSTERS[kind].country;
  const local: Slot = (c) => figures(c) && c.country === country;
  if (kind === "FRANCE") return [local, local, local, local, elected];
  // Pays à petite série : une carte garantie, le reste comme un booster classique.
  if (country) return [local, figures, figures, figures, elected];
  return [figures, figures, figures, figures, elected];
}

/** Tire cinq cartes différentes. Un groupe vide (série absente) se rabat sur tout le catalogue. */
export function drawBooster(kind: BoosterKind, catalogue: Drawable[], rng: Rng): string[] {
  const picked = new Set<string>();
  for (const slot of slots(kind)) {
    const free = catalogue.filter((c) => !picked.has(c.id));
    const group = free.filter(slot);
    const candidates = nearest(group.length ? group : free, drawRarity(rng));
    if (candidates.length) picked.add(candidates[rng(candidates.length)].id);
  }
  return [...picked];
}
