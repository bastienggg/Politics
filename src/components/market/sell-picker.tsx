"use client";

import { useState } from "react";
import Link from "next/link";
import { CardMini } from "@/components/game/card-mini";
import { button } from "@/components/game/chrome";
import type { CardData } from "@/lib/game/cards";
import { cn } from "@/lib/utils";

type Item = { card: CardData; quantity: number };

/** Choix de la carte à vendre : doublons d'abord, puis cartes uniques. */
export function SellPicker({ doubles, singles }: { doubles: Item[]; singles: Item[] }) {
  const [chosen, setChosen] = useState<string | null>(doubles[0]?.card.slug ?? null);

  const grid = (items: Item[]) => (
    <ul className="-mx-2 grid grid-cols-3 justify-items-center gap-x-2 gap-y-3">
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
            {grid(doubles)}
          </section>
        )}
        {singles.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-titre-s text-encre-900">Tes cartes uniques</h2>
            <p className="-mt-1 text-corps-s text-encre-600">Vendue, elle quitte ton hémicycle.</p>
            {grid(singles)}
          </section>
        )}
      </div>
      <div className="sticky bottom-[100px] mt-auto bg-gradient-to-t from-papier from-70% to-transparent px-6 pt-6 pb-3">
        {chosen ? (
          <Link href={`/marche/vendre/${chosen}`} className={cn(button.base, button.primary, button.l)}>
            Fixer le prix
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
