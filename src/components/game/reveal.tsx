"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Mail, X } from "lucide-react";
import type { BoosterKind } from "@/generated/prisma/enums";
import type { CardData } from "@/lib/game/cards";
import { RARITIES } from "@/lib/game/config";
import { play, REVEAL_SOUND } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { LinkHint } from "@/components/shared/link-hint";
import { Card, CardArt, CardBack } from "./card";
import { CardMini } from "./card-mini";
import { button } from "./chrome";

type Drawn = { card: CardData; isNew: boolean; quantity: number };

/** Rayons jaunes derrière une carte légendaire (écran 13). */
const SUNBURST =
  "repeating-conic-gradient(from 0deg at 50% 45%, #f7dc8b33 0deg 9deg, transparent 9deg 18deg), radial-gradient(circle at 50% 45%, #d99b1f88 0%, transparent 60%)";

export function RevealFlow({ cards, stock, kind }: { cards: Drawn[]; stock: number; kind: BoosterKind }) {
  // -1 : pile retournée. 0..n-1 : carte affichée. n : récapitulatif.
  const [step, setStep] = useState(-1);
  const total = cards.length;

  // Un double appui ne doit pas sauter une carte.
  const last = useRef(0);

  function go(next: number) {
    const now = performance.now();
    if (next < total && now - last.current < 250) return;
    last.current = now;
    if (next < total) play(REVEAL_SOUND[cards[next].card.rarity]);
    else {
      // « Tout révéler » : le son de la meilleure carte restante.
      const rest = cards.slice(Math.max(step + 1, 0));
      const order = ["COMMUNE", "RARE", "EPIQUE", "LEGENDAIRE"] as const;
      const best = rest.reduce((m, c) => Math.max(m, order.indexOf(c.card.rarity)), 0);
      play(best >= 2 ? REVEAL_SOUND[order[best]] : "success");
    }
    setStep(next);
  }

  if (step >= total) return <Recap cards={cards} stock={stock} kind={kind} />;

  const current = step >= 0 ? cards[step] : null;
  const legendary = current?.card.rarity === "LEGENDAIRE";

  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      {legendary && <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: SUNBURST }} />}
      {/* Photos des cartes suivantes, chargées d'avance pour apparaître sans attendre. */}
      <div aria-hidden className="pointer-events-none absolute size-0 overflow-hidden">
        {cards.slice(step + 1).map((c) => (
          <CardArt key={c.card.id} card={c.card} sizes="285px" priority />
        ))}
      </div>
      <header className="relative flex items-center justify-between px-5 py-2">
        <div className="flex gap-1.5" aria-label={`Carte ${Math.max(step + 1, 0)} sur ${total}`}>
          {cards.map((_, i) => (
            <span key={i} className={cn("h-1.5 w-6 rounded-full", i <= step ? "bg-kraft-300" : "bg-scene-2")} />
          ))}
        </div>
        <Link href="/boosters" aria-label="Fermer" className="flex size-11 items-center justify-center rounded-full bg-scene-2">
          <X className="size-[22px]" />
          <LinkHint />
        </Link>
      </header>

      <div className="relative flex flex-1 flex-col items-center justify-center gap-5 px-6">
        {current ? (
          <>
            {legendary ? (
              <p className="font-affiche text-affiche-xl text-kraft-300">Légendaire !</p>
            ) : current.isNew ? (
              <span className="rounded-full bg-succes-fond px-3 py-1 text-libelle-s text-succes">Nouvelle carte</span>
            ) : (
              <span className="rounded-full bg-scene-2 px-3 py-1 text-libelle-s text-kraft-300">
                Doublon · tu en as {current.quantity}
              </span>
            )}
            <button type="button" onClick={() => go(step + 1)} aria-label="Carte suivante" key={step} className="animate-in fade-in zoom-in-95 duration-300">
              <Card card={current.card} width={300} priority />
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => go(0)} aria-label="Retourner la première carte" className="relative h-[460px] w-[300px]">
              {/* Pile légèrement décalée : la carte du dessus en dernier. */}
              {[4, 3, 2, 1, 0].map((depth) => (
                <div
                  key={depth}
                  className="absolute top-0 left-0"
                  style={{ transform: `translate(${depth * 3}px, ${depth * 6}px) rotate(${(2 - depth) * 1.5}deg)` }}
                >
                  <CardBack width={300} />
                </div>
              ))}
            </button>
            <p className="text-titre-s">Touche pour retourner la première carte</p>
          </>
        )}
      </div>

      <div className="relative flex flex-col items-center gap-2 px-6 pt-3" style={{ paddingBottom: "max(34px, env(safe-area-inset-bottom))" }}>
        {current && (
          <button type="button" onClick={() => go(step + 1)} className={cn(button.base, button.kraft, button.l)}>
            {step === total - 1 ? "Voir le résumé" : "Carte suivante"}
          </button>
        )}
        {step < total - 1 && (
          <button type="button" onClick={() => go(total)} className="py-2 text-libelle-l text-white">
            Tout révéler
          </button>
        )}
      </div>
    </main>
  );
}

/** 14 Dépouillement terminé. */
function Recap({ cards, stock, kind }: { cards: Drawn[]; stock: number; kind: BoosterKind }) {
  const fresh = cards.filter((c) => c.isNew).length;
  const doubles = cards.length - fresh;
  const duplicate = cards.find((c) => !c.isNew && c.quantity > 1);

  return (
    <main className="flex flex-1 flex-col">
      <header className="flex justify-end px-5 py-2">
        <Link href="/boosters" aria-label="Fermer" className="flex size-11 items-center justify-center rounded-full bg-scene-2">
          <X className="size-[22px]" />
          <LinkHint />
        </Link>
      </header>
      <div className="flex flex-1 flex-col gap-5 px-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-affiche text-affiche-l">Dépouillement terminé</h1>
          <p className="text-corps-l text-kraft-300">
            {fresh} nouvelle{fresh > 1 ? "s" : ""} carte{fresh > 1 ? "s" : ""}, {doubles} doublon{doubles > 1 ? "s" : ""}
          </p>
        </div>
        <ul className="-mx-2 grid grid-cols-3 justify-items-center gap-x-2 gap-y-4">
          {cards.map(({ card, isNew }, i) => (
            <li key={i} className="flex flex-col items-center gap-1.5">
              <Link href={`/collection/${card.slug}`}>
                <CardMini card={card} />
              </Link>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-libelle-xs",
                  isNew ? "bg-succes-fond text-succes" : "bg-scene-2 text-kraft-300",
                )}
              >
                {isNew ? "Nouvelle" : "Doublon"}
              </span>
            </li>
          ))}
        </ul>
        {duplicate && (
          <div className="flex items-center gap-3 rounded-[14px] bg-scene-2 p-3.5">
            <div className="flex flex-1 flex-col">
              <span className="text-libelle-m">
                Tu as {duplicate.quantity} {duplicate.card.shortName}
              </span>
              <span className="text-corps-s text-kraft-300">
                Vente rapide : {RARITIES[duplicate.card.rarity].quickSellPrice} jetons l’unité
              </span>
            </div>
            <Link href="/collection/doublons" className={cn(button.base, button.kraft, button.m)}>
              Vendre
            </Link>
          </div>
        )}
      </div>
      <div className="flex flex-col items-center gap-2 px-6 pt-5" style={{ paddingBottom: "max(34px, env(safe-area-inset-bottom))" }}>
        {stock > 0 && (
          <Link href={`/boosters/ouverture?type=${kind}`} className={cn(button.base, button.kraft, button.l)}>
            <Mail className="size-[22px]" />
            Ouvrir le booster suivant ({stock} en stock)
            <LinkHint />
          </Link>
        )}
        <Link href="/collection" className={cn("py-2 text-libelle-l text-white", stock === 0 && cn(button.base, button.kraft, button.l, "text-encre-900"))}>
          Voir ma collection
          <LinkHint />
        </Link>
      </div>
    </main>
  );
}
