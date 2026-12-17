import type { Country, Era, PoliticalSide, Rarity } from "@/generated/prisma/enums";
import { COUNTRIES, ERAS, RARITIES, SIDES } from "@/lib/game/config";

export const sideOptions = Object.entries(SIDES)
  .sort((a, b) => a[1].order - b[1].order)
  .map(([value, { label }]) => ({ value: value as PoliticalSide, label }));
export const rarityOptions = Object.entries(RARITIES).map(([value, { label }]) => ({ value: value as Rarity, label }));
export const countryOptions = Object.entries(COUNTRIES).map(([value, { label }]) => ({ value: value as Country, label }));
export const eraOptions = Object.entries(ERAS).map(([value, { label }]) => ({ value: value as Era, label }));

export const sideDot: Record<PoliticalSide, string> = {
  EXTREME_GAUCHE: "bg-bord-extreme-gauche",
  GAUCHE: "bg-bord-gauche",
  ECOLOGIE: "bg-bord-ecologie",
  CENTRE: "bg-bord-centre",
  DROITE: "bg-bord-droite",
  EXTREME_DROITE: "bg-bord-extreme-droite",
  HORS_CLIVAGE: "bg-bord-hors-clivage",
};

export const rarityBadge: Record<Rarity, string> = {
  COMMUNE: "bg-rarete-commune text-encre-900",
  RARE: "bg-rarete-rare text-white",
  EPIQUE: "bg-rarete-epique text-white",
  LEGENDAIRE: "bg-rarete-legendaire text-encre-900",
};

export const fmt = new Intl.NumberFormat("fr-FR");
export const fmtDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" });
