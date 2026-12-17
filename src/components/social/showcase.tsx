import { cardGrid, cardHover } from "@/components/game/chrome";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { CardMini } from "@/components/game/card-mini";
import type { CardData } from "@/lib/game/cards";

/** Vitrine : les cartes qu'un joueur a choisi d'exposer (grille de 3). */
export function Showcase({ cards, empty }: { cards: CardData[]; empty: React.ReactNode }) {
  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-[20px] border-[1.5px] border-dashed border-encre-400 bg-creux px-6 py-7 text-center">
        <Sparkles className="size-6 text-encre-600" />
        <div className="text-corps-m text-encre-600">{empty}</div>
      </div>
    );
  }
  return (
    <ul className={cardGrid}>
      {cards.map((card) => (
        <li key={card.id}>
          <Link href={`/collection/${card.slug}`} aria-label={card.name} className={cardHover}>
            <CardMini card={card} width={104} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
