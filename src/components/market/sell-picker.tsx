"use client";

import { useState } from "react";
import Link from "next/link";
import { CardMini } from "@/components/game/card-mini";
import { button, cardGrid } from "@/components/game/chrome";
import type { MiniCard } from "@/lib/game/cards";
import { LinkHint } from "@/components/shared/link-hint";
import { useProgressive } from "@/components/shared/progressive";
import { cn } from "@/lib/utils";

type Item = { card: MiniCard; quantity: number };

/** Choix de la carte à vendre : doublons d'abord, puis cartes uniques. */
export function SellPicker({ doubles, singles }: { doubles: Item[]; singles: Item[] }) {
  const [picked, setChosen] = useState<string | null>(null);
  // Une carte vendue entre-temps ne peut plus être choisie.
  const has = [...doubles, ...singles].some((i) => i.card.slug === picked);
  const chosen = has ? picked : (doubles[0]?.card.slug ?? null);
  const { shown, mark } = useProgressive(doubles.length + singles.length);

  const grid = (items: Item[]) => (
    <ul className={cn("-mx-2 md:mx-0", cardGrid)}>
      {items.map(({ card, quantity }) => {
        const on = chosen === card.slug;
        return (
          <li key={card.id}>
            <button
              type="button"
              onClick={() => setChosen(card.slug)}
              aria-pressed={on}
              aria-label={`${card.name}${quantity > 1 ? `, ${quantity} exemplaires` : ""}`}
              className={cn("rounded-[14px] p-[3px] ring-[3px] transition", on ? "ring-tampon-500" : "ring-transparent")}
            >
              <CardMini card={card} quantity={quantity} width={102} />
            </button>
          </li>
        );
      })}
    </ul>
  );

  if (doubles.length + singles.length === 0) {
    return (
      <div className="mx-6 flex flex-col items-center gap-3 rounded-[20px] bg-white p-6 text-center">
        <p className="text-corps-m text-encre-600">Tu n’as encore aucune carte à vendre. Ouvre un booster pour commencer.</p>
        <Link href="/boosters" className={cn(button.base, button.primary, button.m)}>
          Mes boosters
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3 px-6">
        {doubles.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-titre-s text-encre-900">Tes doublons</h2>
            {grid(doubles.slice(0, shown))}
          </section>
        )}
        {singles.length > 0 && shown > doubles.length && (
          <section className="flex flex-col gap-3">
            <h2 className="text-titre-s text-encre-900">Tes cartes uniques</h2>
            <p className="-mt-1 text-corps-s text-encre-600">Vendue, elle quitte ton hémicycle.</p>
            {grid(singles.slice(0, shown - doubles.length))}
          </section>
        )}
        {mark}
      </div>
      <div className="sticky bottom-[70px] mt-auto lg:bottom-0 bg-gradient-to-t from-papier from-80% to-transparent px-6 pt-6 pb-5 lg:pb-3">
        {chosen ? (
          <Link href={`/marche/vendre/${chosen}`} className={cn(button.base, button.primary, button.l)}>
            Fixer le prix
            <LinkHint />
          </Link>
        ) : (
          <button type="button" disabled className={cn(button.base, button.primary, button.l)}>
            Choisis une carte
          </button>
        )}
      </div>
    </>
  );
}
