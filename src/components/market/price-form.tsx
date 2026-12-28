"use client";

import { useActionState, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { button, formatTokens, TokenIcon } from "@/components/game/chrome";
import { createListingAction, type GameActionState } from "@/lib/game/actions";
import { OFFLINE, safely } from "@/lib/safely";
import { cn } from "@/lib/utils";
import { Price } from "./market-ui";

/** Pas du stepper selon le montant. */
const step = (n: number) => (n < 50 ? 1 : n < 200 ? 5 : n < 1000 ? 10 : 50);

export function PriceForm({
  personalityId,
  initial,
  stats,
  feeRate,
  durations,
  min,
  max,
}: {
  personalityId: string;
  initial: number;
  stats: { sales: number; low: number; average: number; high: number };
  feeRate: number;
  durations: number[];
  min: number;
  max: number;
}) {
  const [state, action, pending] = useActionState<GameActionState, FormData>(
    (prev, form) => safely(() => createListingAction(prev, form), { message: OFFLINE }),
    {},
  );
  const [price, setPrice] = useState(initial);
  const [days, setDays] = useState(durations[1] ?? durations[0]);
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n) || min));
  const fee = Math.max(1, Math.round(price * feeRate));

  const label = (d: number) => (d === 1 ? "24 heures" : `${d} jours`);
  const chip = (on: boolean) =>
    cn(
      "inline-flex h-9 items-center rounded-full px-3.5 text-libelle-m transition",
      on ? "bg-encre-900 text-white" : "border-[1.5px] border-bordure bg-white text-encre-900",
    );

  return (
    <form action={action} className="flex flex-1 flex-col gap-3 px-6">
      <input type="hidden" name="personalityId" value={personalityId} />
      <input type="hidden" name="days" value={days} />
      <div className="flex items-center gap-2 rounded-[20px] bg-white p-2">
        <button
          type="button"
          onClick={() => setPrice((p) => clamp(p - step(p - 1)))}
          disabled={price <= min}
          aria-label="Baisser le prix"
          className="flex size-12 items-center justify-center rounded-[14px] bg-creux text-encre-900 disabled:opacity-40"
        >
          <Minus className="size-5" />
        </button>
        <label className="flex flex-1 items-center justify-center gap-2">
          <TokenIcon size={30} />
          <span className="sr-only">Prix en jetons</span>
          <input
            name="price"
            inputMode="numeric"
            value={price}
            onChange={(e) => setPrice(Number(e.target.value.replace(/\D/g, "").slice(0, 6)) || 0)}
            onBlur={() => setPrice(clamp(price))}
            className="w-[5ch] bg-transparent text-center font-affiche text-affiche-l text-encre-900 outline-none"
          />
        </label>
        <button
          type="button"
          onClick={() => setPrice((p) => clamp(p + step(p)))}
          disabled={price >= max}
          aria-label="Monter le prix"
          className="flex size-12 items-center justify-center rounded-[14px] bg-creux text-encre-900 disabled:opacity-40"
        >
          <Plus className="size-5" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ["Plus bas", stats.low],
            [stats.sales ? "Cote" : "Conseillé", stats.average],
            ["Plus haut", stats.high],
          ] as const
        ).map(([l, v]) => (
          <button
            key={l}
            type="button"
            onClick={() => setPrice(v)}
            className="flex flex-col items-center gap-1 rounded-[14px] bg-white py-2.5"
          >
            <span className="text-corps-s text-encre-600">{l}</span>
            <Price value={v} size="s" />
          </button>
        ))}
      </div>
      {stats.sales === 0 && <p className="text-corps-s text-encre-600">Pas encore de vente de cette carte : ces repères sont indicatifs.</p>}

      <fieldset className="flex flex-col gap-2">
        <legend className="pb-2 text-libelle-l text-encre-900">Durée de l’annonce</legend>
        <div className="flex gap-2">
          {durations.map((d) => (
            <button key={d} type="button" aria-pressed={d === days} onClick={() => setDays(d)} className={chip(d === days)}>
              {label(d)}
            </button>
          ))}
        </div>
      </fieldset>

      <dl className="flex flex-col divide-y divide-bordure rounded-[20px] bg-white px-4">
        <div className="flex items-center justify-between py-3">
          <dt className="text-corps-m text-encre-600">Frais de marché ({Math.round(feeRate * 100)} %)</dt>
          <dd>
            <Price value={fee} size="s" />
          </dd>
        </div>
        <div className="flex items-center justify-between py-3">
          <dt className="text-corps-m text-encre-600">Tu reçois</dt>
          <dd>
            <Price value={Math.max(0, price - fee)} />
          </dd>
        </div>
      </dl>
      <p className="text-corps-s text-encre-600">
        Pendant l’annonce, la carte quitte ta collection. Elle revient si tu la retires ou si personne ne l’achète.
      </p>

      {state.message && (
        <p role="alert" className="rounded-[14px] bg-erreur-fond px-4 py-3 text-libelle-s text-erreur">
          {state.message}
        </p>
      )}
      <div className="mt-auto pt-2 pb-4">
        <button type="submit" disabled={pending || price < min} className={cn(button.base, button.primary, button.l)}>
          {pending ? "Mise en vente…" : `Mettre en vente pour ${formatTokens(price)} jetons`}
        </button>
      </div>
    </form>
  );
}
