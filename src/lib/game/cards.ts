import "server-only";
import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import type { CardSet, Country, Era, PoliticalSide, Rarity } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { COUNTRIES, SETS, SIDES } from "@/lib/game/config";

/** Ce qu'il faut pour dessiner une carte (grande, mini ou siège de l'hémicycle). */
export type CardData = {
  id: string;
  slug: string;
  number: number;
  name: string;
  firstName: string;
  lastName: string;
  shortName: string;
  side: PoliticalSide;
  country: Country;
  set: CardSet;
  rarity: Rarity;
  era: Era;
  party: string | null;
  dates: string;
  role: string | null;
  summary: string | null;
  imageUrl: string | null;
};

/** Le strict nécessaire pour une carte mini : c'est ce que reçoivent les longues grilles. */
export type MiniCard = Pick<
  CardData,
  "id" | "slug" | "name" | "firstName" | "lastName" | "shortName" | "side" | "country" | "rarity" | "imageUrl"
>;

export const toMini = ({ id, slug, name, firstName, lastName, shortName, side, country, rarity, imageUrl }: CardData): MiniCard => ({
  id, slug, name, firstName, lastName, shortName, side, country, rarity, imageUrl,
});

/** Importance d'une fonction : la plus haute s'affiche sur la carte. */
function weight(title: string) {
  const t = title.toLowerCase();
  if (t.includes("président de la république") || t.includes("présidente de la république")) return 10;
  if (t.includes("président des états-unis") || t.includes("chef de l’état") || t.startsWith("roi ") || t.includes("chancel")) return 10;
  if (
    t.includes("premier ministre") ||
    t.includes("première ministre") ||
    t.includes("président du conseil") ||
    t.includes("présidente du conseil") ||
    t.includes("président du gouvernement") ||
    t.includes("ministre-président")
  )
    return 9;
  if (t.startsWith("président") || t.startsWith("présidente")) return 7;
  if (t.includes("ministre") || t.includes("garde des sceaux")) return 6;
  if (t.includes("maire")) return 4;
  return 3;
}

function splitName(name: string, shortName: string) {
  if (name.endsWith(shortName) && name.length > shortName.length) {
    return { firstName: name.slice(0, -shortName.length).trim(), lastName: shortName };
  }
  const [first, ...rest] = name.split(" ");
  return rest.length ? { firstName: first, lastName: rest.join(" ") } : { firstName: "", lastName: name };
}

/** Deuxième phrase de la biographie (la première répète le nom et les dates). */
function summarize(biography: string | null) {
  if (!biography) return null;
  const sentences = biography.match(/[^.!?]+[.!?]+/g) ?? [biography];
  return (sentences[1] ?? sentences[0]).trim();
}

/** Étiquette du cache du catalogue, invalidée par l'admin à chaque modification de carte. */
export const CATALOGUE_TAG = "catalogue";

/**
 * Catalogue en cache serveur : il ne change qu'avec l'admin, inutile de
 * relire toutes les fiches et leurs carrières à chaque page.
 */
async function loadCatalogue(): Promise<CardData[]> {
  "use cache";
  cacheTag(CATALOGUE_TAG);
  cacheLife("days");
  const rows = await db.personality.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      shortName: true,
      side: true,
      country: true,
      set: true,
      tagline: true,
      rarity: true,
      era: true,
      party: true,
      birthYear: true,
      deathYear: true,
      biography: true,
      imageUrl: true,
      seatOrder: true,
      career: { select: { title: true, period: true } },
    },
  });
  // Les élus gardent leur numéro (seatOrder ne change jamais) ; les figures sont rangées de gauche à droite.
  const elected = (s: CardSet) => s !== "FIGURES";
  rows.sort((a, b) => SETS[a.set].order - SETS[b.set].order || (elected(a.set) ? a.seatOrder - b.seatOrder : 0) || COUNTRIES[a.country].order - COUNTRIES[b.country].order || SIDES[a.side].order - SIDES[b.side].order || a.seatOrder - b.seatOrder || a.name.localeCompare(b.name, "fr"));
  return rows.map((p, i) => {
    const best = [...p.career].sort((a, b) => weight(b.title) - weight(a.title))[0];
    return {
      id: p.id,
      slug: p.slug,
      number: elected(p.set) ? SETS[p.set].firstNumber + p.seatOrder : i + 1,
      name: p.name,
      shortName: p.shortName,
      ...splitName(p.name, p.shortName),
      side: p.side,
      country: p.country,
      set: p.set,
      rarity: p.rarity,
      era: p.era,
      party: p.party,
      dates: p.birthYear ? `${p.birthYear}–${p.deathYear ?? ""}`.replace(/–$/, "") : "",
      role: elected(p.set) ? p.tagline : (best?.title ?? null),
      summary: summarize(p.biography),
      imageUrl: p.imageUrl,
    };
  });
}

export const getCatalogue = cache(loadCatalogue);

export const formatNumber = (n: number) => `N° ${String(n).padStart(3, "0")}`;

/** Quantités possédées par l'utilisateur, par identifiant de personnalité. */
export const getOwned = cache(async (userId: string) => {
  const cards = await db.userCard.findMany({
    where: { userId, quantity: { gt: 0 } },
    select: { personalityId: true, quantity: true, firstObtainedAt: true },
  });
  return new Map(cards.map((c) => [c.personalityId, c]));
});
