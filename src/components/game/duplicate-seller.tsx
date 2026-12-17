"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus } from "lucide-react";
import { quickSellAction } from "@/lib/game/actions";
import type { CardData } from "@/lib/game/cards";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { CardMini } from "./card-mini";
import { button, TokenIcon } from "./chrome";

type Row = { card: CardData; extra: number; price: number };

/** Liste des doublons avec un sélecteur −/+ et le total à recevoir. */
export function DuplicateSeller({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [qty, setQty] = useState<Record<string, number>>(() => Object.fromEntries(rows.map((r) => [r.card.id, r.extra])));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const count = rows.reduce((n, r) => n + (qty[r.card.id] ?? 0), 0);
  const total = rows.reduce((n, r) => n + (qty[r.card.id] ?? 0) * r.price, 0);

  function sell() {
    setMessage(null);
    startTransition(async () => {
      const res = await quickSellAction(rows.map((r) => ({ personalityId: r.card.id, quantity: qty[r.card.id] ?? 0 })));
      setMessage({ ok: !!res.ok, text: res.message ?? "" });
      play(res.ok ? "coin" : "error");
      if (res.ok) router.refresh();
    });
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-col gap-3 px-6 pt-4">
        {message?.ok && (
          <p role="status" className="rounded-[14px] bg-succes-fond px-4 py-3 text-libelle-s text-succes">
            {message.text}
          </p>
        )}
        <p className="text-corps-m text-encre-600">Aucun doublon pour le moment. Ils apparaîtront ici après tes prochains boosters.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <ul className="flex flex-col gap-2.5 px-6 pt-2">
        {rows.map(({ card, extra, price }) => {
          const n = qty[card.id] ?? 0;
          const set = (v: number) => setQty((q) => ({ ...q, [card.id]: Math.max(0, Math.min(extra, v)) }));
          return (
            <li key={card.id} className="flex items-center gap-3 rounded-[14px] bg-white p-2.5">
              <CardMini card={card} width={54} />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-libelle-l text-encre-900">{card.name}</span>
                <span className="text-corps-s text-encre-600">
                  {extra} en double · {price} jetons l’unité
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => set(n - 1)} disabled={n === 0} aria-label={`Un ${card.shortName} de moins`} className="flex size-9 items-center justify-center rounded-full bg-creux text-encre-900 disabled:opacity-40">
                  <Minus className="size-4" />
                </button>
                <span className="w-6 text-center text-libelle-l tabular-nums" aria-live="polite">
                  {n}
                </span>
                <button type="button" onClick={() => set(n + 1)} disabled={n === extra} aria-label={`Un ${card.shortName} de plus`} className="flex size-9 items-center justify-center rounded-full bg-creux text-encre-900 disabled:opacity-40">
                  <Plus className="size-4" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="px-6 pt-3 text-corps-s text-encre-600">Tu gardes toujours un exemplaire de chaque carte.</p>
      <div className="mt-auto flex flex-col gap-3 px-6 pt-5">
        {message && (
          <p role="status" className={cn("rounded-[14px] px-4 py-3 text-libelle-s", message.ok ? "bg-succes-fond text-succes" : "bg-erreur-fond text-erreur")}>
            {message.text}
          </p>
        )}
        <div className="flex items-center justify-between">
          <span className="text-corps-l text-encre-600">Tu reçois</span>
          <span className="flex items-center gap-1.5 text-titre-s text-encre-900">
            <TokenIcon size={22} />
            {total}
          </span>
        </div>
        <button type="button" onClick={sell} disabled={pending || count === 0} className={cn(button.base, button.primary, button.l)}>
          {pending ? "Vente…" : `Vendre ${count} carte${count > 1 ? "s" : ""}`}
        </button>
      </div>
    </div>
  );
}
