import { Heart } from "lucide-react";
import type { MiniCard } from "@/lib/game/cards";
import { cn } from "@/lib/utils";
import { RARITIES, SIDES } from "@/lib/game/config";
import { CardArt, CountryFlag, frameStyle, RARITY_PILL, SIDE_BG } from "./card";

/** Carte mini (108 × 150) des grilles : collection, récapitulatif, doublons. */
export function CardMini({
  card,
  quantity,
  width = 108,
  className,
}: {
  card: MiniCard;
  /** Affiche « ×2 » quand l'utilisateur possède plusieurs exemplaires. */
  quantity?: number;
  width?: number;
  className?: string;
}) {
  const frame = frameStyle(card.rarity);
  return (
    <div style={{ width, height: (width * 150) / 108 }} className={cn("shrink-0", className)}>
      <div
        style={{ zoom: width / 108, ...frame.style }}
        className={cn(
          "relative flex h-[150px] w-[108px] flex-col rounded-[11px] p-1 text-left shadow-[0_3px_8px_#1e123829]",
          frame.className,
        )}
      >
        <div className="relative h-[92px] w-full overflow-hidden rounded-t-[7px]">
          <CardArt card={card} sizes={`${Math.ceil(width * 1.2)}px`} />
          <CountryFlag country={card.country} className="absolute top-1 right-1.5 text-[13px] leading-none drop-shadow" />
        </div>
        <div className="flex h-[50px] flex-col justify-between rounded-b-[7px] bg-white px-[7px] pt-1.5 pb-[7px]">
          <p className="truncate font-affiche text-affiche-xs text-encre-900">
            {/* Les lecteurs d'écran entendent le nom complet, pas seulement le nom court. */}
            {card.name.endsWith(card.shortName) && <span className="sr-only">{card.name.slice(0, -card.shortName.length)}</span>}
            {card.shortName}{" "}
          </p>
          <div className="flex items-center justify-between">
            <span className={cn("rounded-full px-[5px] py-px text-[8.5px] leading-[11px] font-bold", RARITY_PILL[card.rarity])}>
              {RARITIES[card.rarity].label}
            </span>{" "}
            {/* Le bord politique n'est montré que par sa couleur : il est aussi dit. */}
            <span className="sr-only">{SIDES[card.side].label}</span>
            <span className={cn("h-[5px] w-[22px] rounded-[3px]", SIDE_BG[card.side])} />
          </div>
        </div>
        {quantity !== undefined && quantity > 1 && (
          <span className="absolute top-2 left-2 rounded-full bg-encre-900 px-[7px] py-0.5 text-libelle-xs text-white">
            ×{quantity}
          </span>
        )}
      </div>
    </div>
  );
}

/** Emplacement d'une carte pas encore obtenue. */
export function CardMissing({ number, wished = false, width = 108, className }: { number: number; wished?: boolean; width?: number; className?: string }) {
  return (
    <div style={{ width, height: (width * 150) / 108 }} className={cn("shrink-0", className)}>
      <div
        style={{ zoom: width / 108 }}
        className="relative flex h-[150px] w-[108px] flex-col items-center justify-center gap-1 rounded-[11px] border-[1.5px] border-dashed border-encre-400 bg-creux text-encre-600"
      >
        <span className="font-affiche text-affiche-s">N° {String(number).padStart(3, "0")}</span>{" "}
        <span className="text-libelle-xs">À trouver</span>
        {wished && <Heart role="img" aria-label="Dans ta wishlist" className="absolute top-2 right-2 size-4 fill-bord-gauche text-bord-gauche" />}
      </div>
    </div>
  );
}
