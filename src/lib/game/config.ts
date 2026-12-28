import type { BoosterKind, CardSet, Country, Era, PoliticalSide, Rarity } from "@/generated/prisma/enums";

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
  /** Cartes de la wishlist d'un joueur, au plus. */
  maxWishlist: 100,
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

/**
 * Époques, nommées d'après la France. Les cartes étrangères sont rangées
 * dans la période correspondante (dates entre parenthèses dans les filtres).
 */
export const ERAS: Record<Era, { label: string; period: string }> = {
  REVOLUTION: { label: "Révolution", period: "avant 1870" },
  TROISIEME_REPUBLIQUE: { label: "IIIe République", period: "1870–1945" },
  QUATRIEME_REPUBLIQUE: { label: "IVe République", period: "1945–1958" },
  CINQUIEME_REPUBLIQUE: { label: "Ve République", period: "depuis 1958" },
};

/** Pays, dans l'ordre de numérotation des cartes. */
export const COUNTRIES: Record<Country, { label: string; flag: string; order: number }> = {
  FRANCE: { label: "France", flag: "🇫🇷", order: 0 },
  ESPAGNE: { label: "Espagne", flag: "🇪🇸", order: 1 },
  ITALIE: { label: "Italie", flag: "🇮🇹", order: 2 },
  ALLEMAGNE: { label: "Allemagne", flag: "🇩🇪", order: 3 },
  ETATS_UNIS: { label: "États-Unis", flag: "🇺🇸", order: 4 },
};

/**
 * Séries de la collection. Les numéros sont fixes : chaque série a sa plage,
 * pour qu'un nouvel élu ne décale jamais les cartes déjà distribuées.
 */
export const SETS: Record<CardSet, { label: string; slug: string; order: number; firstNumber: number }> = {
  FIGURES: { label: "Figures", slug: "figures", order: 0, firstNumber: 1 },
  DEPUTES: { label: "Députés", slug: "deputes", order: 1, firstNumber: 1001 },
  MAIRES: { label: "Maires", slug: "maires", order: 2, firstNumber: 2001 },
};

/** Types de boosters. Le contenu exact est tiré dans src/lib/game/draw.ts. */
export const BOOSTERS: Record<BoosterKind, { label: string; icon: string; country?: Country; contents: string; band: string[] }> = {
  CLASSIQUE: { label: "Classique", icon: "✉️", contents: "4 figures de tous les pays et 1 élu d’aujourd’hui.", band: ["#4b2e83", "#efcf9f", "#4b2e83"] },
  FRANCE: { label: "France", icon: "🇫🇷", country: "FRANCE", contents: "4 figures françaises et 1 élu d’aujourd’hui.", band: ["#22418f", "#ffffff", "#d8343f"] },
  ESPAGNE: { label: "Espagne", icon: "🇪🇸", country: "ESPAGNE", contents: "Au moins 1 carte espagnole, 3 figures et 1 élu.", band: ["#c8202f", "#f4c430", "#c8202f"] },
  ITALIE: { label: "Italie", icon: "🇮🇹", country: "ITALIE", contents: "Au moins 1 carte italienne, 3 figures et 1 élu.", band: ["#1f8a4c", "#ffffff", "#d0312d"] },
  ALLEMAGNE: { label: "Allemagne", icon: "🇩🇪", country: "ALLEMAGNE", contents: "Au moins 1 carte allemande, 3 figures et 1 élu.", band: ["#1b1b1b", "#d0202a", "#f2c230"] },
  ETATS_UNIS: { label: "États-Unis", icon: "🇺🇸", country: "ETATS_UNIS", contents: "Au moins 1 carte américaine, 3 figures et 1 élu.", band: ["#2a3f7f", "#ffffff", "#c22f3c"] },
  ASSEMBLEE: { label: "Assemblée", icon: "🏛️", contents: "5 députés en exercice.", band: ["#dd3f68", "#e39a12", "#2c78d4"] },
  MAIRIES: { label: "Mairies", icon: "🏘️", contents: "5 maires de grandes villes.", band: ["#22418f", "#efcf9f", "#d8343f"] },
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
