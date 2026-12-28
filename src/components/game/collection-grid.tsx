"use client";

import Link from "next/link";
import { LinkHint } from "@/components/shared/link-hint";
import { useProgressive } from "@/components/shared/progressive";
import type { MiniCard } from "@/lib/game/cards";
import { cn } from "@/lib/utils";
import { CardMini, CardMissing } from "./card-mini";
import { cardGrid, cardHover } from "./chrome";

/** Une carte obtenue, ou seulement son numéro : le nom reste une surprise. */
export type Slot = { card: MiniCard; quantity: number } | { slug: string; number: number; wished: boolean };

export function CollectionGrid({ slots }: { slots: Slot[] }) {
  const { shown, mark } = useProgressive(slots.length);
  return (
    <>
      <ul className={cn("-mx-2 md:mx-0", cardGrid)}>
        {slots.slice(0, shown).map((s) =>
          "card" in s ? (
            <li key={s.card.slug}>
              <Link href={`/collection/${s.card.slug}`} aria-label={s.card.name} className={cardHover}>
                <CardMini card={s.card} quantity={s.quantity} />
                <LinkHint />
              </Link>
            </li>
          ) : (
            <li key={s.slug}>
              <Link href={`/collection/${s.slug}`} aria-label={`Carte N° ${s.number}, à trouver`} className={cardHover}>
                <CardMissing number={s.number} wished={s.wished} />
                <LinkHint />
              </Link>
            </li>
          ),
        )}
      </ul>
      {mark}
    </>
  );
}
