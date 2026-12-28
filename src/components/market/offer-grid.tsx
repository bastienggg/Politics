"use client";

import Link from "next/link";
import { CardMini } from "@/components/game/card-mini";
import { LinkHint } from "@/components/shared/link-hint";
import { useProgressive } from "@/components/shared/progressive";
import type { MiniCard } from "@/lib/game/cards";
import { Price } from "./market-ui";

/** Annonces du marché, une tuile par personnalité. */
export function OfferGrid({ offers }: { offers: { card: MiniCard; price: number; count: number }[] }) {
  const { shown, mark } = useProgressive(offers.length);
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] lg:gap-4">
        {offers.slice(0, shown).map(({ card, price, count }) => (
          <li key={card.id}>
            <Link href={`/marche/${card.slug}`} className="flex flex-col items-center gap-2.5 rounded-[20px] bg-white px-3 pt-3.5 pb-3 transition">
              <CardMini card={card} width={116} />
              <span className="flex w-full flex-wrap items-center justify-between gap-x-1">
                <Price value={price} />
                <span className="text-corps-s whitespace-nowrap text-encre-600">
                  {count} offre{count > 1 ? "s" : ""}
                </span>
              </span>
              <LinkHint />
            </Link>
          </li>
        ))}
      </ul>
      {mark}
    </>
  );
}
