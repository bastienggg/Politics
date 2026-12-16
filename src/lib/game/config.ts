import type { Era, PoliticalSide, Rarity } from "@/generated/prisma/enums";

/** Règles du jeu, reprises de l'écran « Règles et probabilités ». */
export const GAME = {
  cardsPerBooster: 5,
  /** Un lot de boosters offert toutes les 2 heures. */
  boosterIntervalMs: 2 * 60 * 60 * 1000,
  /** Boosters par lot. */
  boostersPerGrant: 5,
  /** Nombre maximal de boosters du minuteur gardés en stock (un lot). */
  maxStoredBoosters: 5,
  welcomeTokens: 200,
  /** Un lot complet à l'inscription. */
  welcomeBoosters: 5,
  /** Frais de marché retenus au vendeur. */
  marketFeeRate: 0.05,
  listingDurationsDays: [1, 3, 7] as const,
  /** Bonus de connexion J1 à J7 (J7 boucle ensuite). */
  dailyLoginRewards: [10, 15, 20, 25, 30, 40, 50] as const,
  totalPersonalities: 120,
} as const;

export const RARITIES: Record<
  Rarity,
  { label: string; probability: number; quickSellPrice: number }
> = {
  COMMUNE: { label: "Commune", probability: 0.6, quickSellPrice: 5 },
  RARE: { label: "Rare", probability: 0.28, quickSellPrice: 20 },
  EPIQUE: { label: "Épique", probability: 0.1, quickSellPrice: 80 },
  LEGENDAIRE: { label: "Légendaire", probability: 0.02, quickSellPrice: 300 },
};

/** Ordre de gauche à droite dans l'hémicycle. */
export const SIDES: Record<PoliticalSide, { label: string; order: number }> = {
  EXTREME_GAUCHE: { label: "Extrême gauche", order: 0 },
  GAUCHE: { label: "Gauche", order: 1 },
  ECOLOGIE: { label: "Écologie", order: 2 },
  CENTRE: { label: "Centre", order: 3 },
  DROITE: { label: "Droite", order: 4 },
  EXTREME_DROITE: { label: "Extrême droite", order: 5 },
  HORS_CLIVAGE: { label: "Hors clivage", order: 6 },
};

export const ERAS: Record<Era, { label: string }> = {
  REVOLUTION: { label: "Révolution" },
  TROISIEME_REPUBLIQUE: { label: "IIIe République" },
  QUATRIEME_REPUBLIQUE: { label: "IVe République" },
  CINQUIEME_REPUBLIQUE: { label: "Ve République" },
};

/** Emblèmes proposés à l'écran « Pseudo et avatar » : objet et couleur de fond. */
export const EMBLEMS = {
  micro: { label: "Micro", color: "bg-bord-droite" },
  balance: { label: "Balance", color: "bg-tampon-500" },
  ballon: { label: "Montgolfière", color: "bg-bord-gauche" },
  feuille: { label: "Feuille", color: "bg-bord-ecologie" },
  pomme: { label: "Pomme", color: "bg-bord-extreme-gauche" },
  plume: { label: "Plume", color: "bg-bord-hors-clivage" },
  pyramide: { label: "Pyramide", color: "bg-encre-900" },
  moustache: { label: "Moustache", color: "bg-bord-centre" },
} as const;
export type Emblem = keyof typeof EMBLEMS;
export const EMBLEM_IDS = Object.keys(EMBLEMS) as [Emblem, ...Emblem[]];
