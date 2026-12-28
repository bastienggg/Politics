import Image from "next/image";
import type { Country, PoliticalSide, Rarity } from "@/generated/prisma/enums";
import type { CardData, MiniCard } from "@/lib/game/cards";
import { COUNTRIES, RARITIES, SIDES } from "@/lib/game/config";
import { cn } from "@/lib/utils";

/*
 * Carte à collectionner, d'après le composant Figma « Carte » (300 × 430).
 * Bord = couleur du panneau. Rareté = cadre + motif + pastille nommée. La photo libre
 * de droits remplace l'objet illustré, comme prévu dans la maquette.
 */

export const SIDE_BG: Record<PoliticalSide, string> = {
  EXTREME_GAUCHE: "bg-bord-extreme-gauche",
  GAUCHE: "bg-bord-gauche",
  ECOLOGIE: "bg-bord-ecologie",
  CENTRE: "bg-bord-centre",
  DROITE: "bg-bord-droite",
  EXTREME_DROITE: "bg-bord-extreme-droite",
  HORS_CLIVAGE: "bg-bord-hors-clivage",
};

/** Couleur du bord à 18 % (fond du badge). */
export const SIDE_TINT: Record<PoliticalSide, string> = {
  EXTREME_GAUCHE: "bg-bord-extreme-gauche/18",
  GAUCHE: "bg-bord-gauche/18",
  ECOLOGIE: "bg-bord-ecologie/18",
  CENTRE: "bg-bord-centre/18",
  DROITE: "bg-bord-droite/18",
  EXTREME_DROITE: "bg-bord-extreme-droite/18",
  HORS_CLIVAGE: "bg-bord-hors-clivage/18",
};

export const SIDE_FILL: Record<PoliticalSide, string> = {
  EXTREME_GAUCHE: "#8e1a33",
  GAUCHE: "#dd3f68",
  ECOLOGIE: "#2b8f55",
  CENTRE: "#e39a12",
  DROITE: "#2c78d4",
  EXTREME_DROITE: "#22336b",
  HORS_CLIVAGE: "#75698a",
};

const GOLD =
  "linear-gradient(125deg, #f7dc8b 14.286%, #d99b1f 34.286%, #fff3c4 48.571%, #dda22b 62.857%, #f8e19a 85.714%)";

/** Cadre de la carte selon la rareté. */
export function frameStyle(rarity: Rarity): { className: string; style?: React.CSSProperties } {
  switch (rarity) {
    case "LEGENDAIRE":
      return { className: "", style: { backgroundImage: GOLD } };
    case "EPIQUE":
      return { className: "bg-rarete-epique" };
    case "RARE":
      return { className: "bg-rarete-rare" };
    default:
      return { className: "bg-white" };
  }
}

const MOTIF: Record<Rarity, string> = {
  COMMUNE: "/ui/carte/motif-commune.svg",
  RARE: "/ui/carte/motif-rare.svg",
  EPIQUE: "/ui/carte/motif-epique.svg",
  LEGENDAIRE: "/ui/carte/motif-legendaire.svg",
};

const DOTS: Record<Rarity, { src: string; width: number }> = {
  COMMUNE: { src: "/ui/carte/points-commune.svg", width: 7 },
  RARE: { src: "/ui/carte/points-rare.svg", width: 16.45 },
  EPIQUE: { src: "/ui/carte/points-epique.svg", width: 25.9 },
  LEGENDAIRE: { src: "/ui/carte/points-legendaire.svg", width: 35.35 },
};

/** Points de rareté (1 à 4), hauteur 7 px par défaut. */
export function RarityDots({ rarity, height = 7 }: { rarity: Rarity; height?: number }) {
  const { src, width } = DOTS[rarity];
  // eslint-disable-next-line @next/next/no-img-element -- SVG statique minuscule
  return <img src={src} alt="" width={(width * height) / 7} height={height} className="block shrink-0" />;
}

/** Pastille de rareté en toutes lettres, aux couleurs du cadre. */
export const RARITY_PILL: Record<Rarity, string> = {
  COMMUNE: "bg-rarete-commune text-encre-900",
  RARE: "bg-rarete-rare text-encre-900",
  EPIQUE: "bg-rarete-epique text-white",
  LEGENDAIRE: "bg-rarete-legendaire text-encre-900",
};

/** Drapeau d'une carte étrangère (rien pour la France). */
export function CountryFlag({ country, className }: { country: Country; className?: string }) {
  if (country === "FRANCE") return null;
  return (
    <span role="img" aria-label={COUNTRIES[country].label} title={COUNTRIES[country].label} className={className}>
      {COUNTRIES[country].flag}
    </span>
  );
}

export function SideBadge({ side, small = false }: { side: PoliticalSide; small?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full py-1 pr-2.5 pl-2 text-libelle-xs text-encre-900",
        SIDE_TINT[side],
        small && "gap-1 py-0.5 pr-1.5 pl-1.5 text-[9px]",
      )}
    >
      <span className={cn("size-2 rounded-full", SIDE_BG[side], small && "size-1.5")} />
      {SIDES[side].label}
    </span>
  );
}

export function RarityBadge({ rarity, label }: { rarity: Rarity; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-encre-900 px-2.5 py-1 text-libelle-xs text-white">
      <RarityDots rarity={rarity} height={6} />
      {label}
    </span>
  );
}

/** Zone d'illustration : couleur du bord, motif de rareté, photo. */
export function CardArt({ card, sizes, priority }: { card: MiniCard; sizes: string; priority?: boolean }) {
  return (
    <div className={cn("relative size-full overflow-hidden", SIDE_BG[card.side])}>
      {!card.imageUrl && (
        // Pas de photo libre de droits : le motif de rareté et les initiales.
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- motif décoratif */}
          <img src={MOTIF[card.rarity]} alt="" className="absolute inset-0 size-full object-cover" />
        <span aria-hidden className="absolute inset-0 flex items-center justify-center font-affiche text-[56px] leading-none text-white/90">
          {(card.firstName[0] ?? "") + (card.lastName[0] ?? "")}
        </span>
        </>
      )}
      {card.imageUrl && (
        <Image
          src={card.imageUrl}
          alt={`Portrait de ${card.name}`}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover object-[center_20%]"
        />
      )}
    </div>
  );
}

/** Grande carte, dessinée à 300 × 430 puis mise à l'échelle avec `width`. */
export function Card({
  card,
  width = 300,
  priority,
  className,
}: {
  card: CardData;
  width?: number;
  priority?: boolean;
  className?: string;
}) {
  const frame = frameStyle(card.rarity);
  return (
    <div style={{ width, height: (width * 430) / 300 }} className={cn("shrink-0", className)}>
      <article
        aria-label={card.name}
        style={{ zoom: width / 300, ...frame.style }}
        className={cn(
          "flex h-[430px] w-[300px] flex-col rounded-[18px] p-2 text-left shadow-[0_3px_8px_#1e123829]",
          frame.className,
        )}
      >
        <div className="relative h-[208px] w-full overflow-hidden rounded-t-[12px]">
          <CardArt card={card} sizes={`${Math.ceil(width * 0.95)}px`} priority={priority} />
          <span className="absolute top-2.5 left-2.5 flex items-center gap-1 rounded-full bg-encre-900 px-[9px] py-1 text-libelle-xs text-white">
            N° {String(card.number).padStart(3, "0")}
            <CountryFlag country={card.country} className="text-[12px] leading-none" />
          </span>
          <span className="absolute top-2.5 right-2.5 flex items-center gap-1.5 rounded-full bg-encre-900 py-1 pr-2.5 pl-2 text-libelle-xs text-white">
            <RarityDots rarity={card.rarity} />
            {RARITIES[card.rarity].label}
          </span>
        </div>
        <div className="flex h-[206px] flex-col rounded-b-[12px] bg-white px-3.5 pt-2.5 pb-3">
          <div className="flex justify-between gap-2 font-affiche text-affiche-s text-encre-600">
            <span className="truncate">{card.firstName}</span>
            <span className="shrink-0">{card.dates}</span>
          </div>
          <p className="truncate font-affiche text-affiche-l text-encre-900">{card.lastName}</p>
          <div className="flex min-h-0 flex-1 flex-col gap-[3px] pt-1 text-[13px]">
            {/* Une fonction longue prend deux lignes, le résumé en perd une. */}
            {card.role && <p className="line-clamp-2 text-libelle-s text-encre-900">{card.role}</p>}
            {card.summary && (
              <p className={cn("text-corps-s text-encre-600", (card.role?.length ?? 0) > 40 ? "line-clamp-2" : "line-clamp-3")}>
                {card.summary}
              </p>
            )}
          </div>
          <div className="flex items-center justify-between gap-2">
            <SideBadge side={card.side} />
            {card.party && <span className="truncate text-libelle-xs text-encre-600">{card.party}</span>}
          </div>
        </div>
      </article>
    </div>
  );
}

/** Dos de carte (composant Figma « Dos de carte »). */
export function CardBack({ width = 300, className }: { width?: number; className?: string }) {
  return (
    <div style={{ width, height: (width * 430) / 300 }} className={cn("shrink-0", className)}>
      <div
        style={{ zoom: width / 300 }}
        className="relative h-[430px] w-[300px] rounded-[18px] bg-white shadow-[0_3px_8px_#1e123829]"
      >
        <div className="absolute inset-2 rounded-[12px] bg-tampon-700" />
        {/* eslint-disable-next-line @next/next/no-img-element -- illustration vectorielle */}
        <img src="/ui/booster/hemicycle-dos.svg" alt="" className="absolute top-[130px] left-[50px] h-[105.5px] w-[200px]" />
        <p className="absolute top-[252px] w-full text-center font-affiche text-affiche-xl text-white">Polictic’s</p>
      </div>
    </div>
  );
}
