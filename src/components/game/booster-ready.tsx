/* eslint-disable @next/next/no-img-element -- illustration vectorielle du Figma */
"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import type { BoosterKind } from "@/generated/prisma/enums";
import { BOOSTERS, GAME } from "@/lib/game/config";
import { cn } from "@/lib/utils";
import { LinkHint } from "@/components/shared/link-hint";
import { BoosterEnvelope } from "./booster";
import { button } from "./chrome";
import { NextBoosterIn } from "./countdown";

export function Stock({ stock }: { stock: number }) {
  return (
    <div className="flex gap-[5px]" role="img" aria-label={`${stock} boosters sur ${GAME.maxStoredBoosters}`}>
      {Array.from({ length: GAME.maxStoredBoosters }, (_, i) =>
        i < stock ? (
          <span
            key={i}
            className="flex h-9 w-[27px] items-center justify-center rounded-[6px] border-[1.5px] border-kraft-700 bg-kraft-500 text-encre-900"
          >
            <Mail className="size-[18px]" strokeWidth={2} />
          </span>
        ) : (
          <span key={i} className="h-9 w-[27px] rounded-[6px] border-[1.5px] border-dashed border-encre-400" />
        ),
      )}
    </div>
  );
}

/** 08 Boosters, prêt à ouvrir : choix du type, puis ouverture. */
export function BoosterReady({ stock, nextAt, initialKind }: { stock: number; nextAt: string | null; initialKind: BoosterKind }) {
  const [kind, setKind] = useState(initialKind);
  const href = `/boosters/ouverture?type=${kind}`;
  return (
    <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:gap-12 lg:rounded-[28px] lg:bg-white lg:p-8">
      <div className="relative -mx-6 flex h-[372px] items-start justify-center overflow-hidden pt-3 max-lg:[@media(max-height:740px)]:[zoom:0.74] lg:mx-0 lg:h-[392px] lg:min-w-0 lg:flex-1">
        <img
          src="/ui/hemicycle-fond.svg"
          alt=""
          className="pointer-events-none absolute top-[-10px] left-1/2 h-[287.5px] w-[560px] max-w-none -translate-x-1/2"
        />
        <Link href={href} className="relative transition active:scale-95">
          <BoosterEnvelope kind={kind} />
          <span className="sr-only"> Ouvrir un booster</span>
          <LinkHint />
        </Link>
      </div>
      <div className="flex min-w-0 flex-col gap-3.5 lg:w-[400px] lg:shrink-0 lg:gap-5">
        <fieldset className="flex min-w-0 flex-col gap-2.5">
          <legend className="mb-2.5 text-titre-s text-encre-900">Choisis ton booster</legend>
          <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
            {(Object.keys(BOOSTERS) as BoosterKind[]).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={k === kind}
                onClick={() => setKind(k)}
                className={cn(
                  "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-libelle-m transition",
                  k === kind ? "bg-encre-900 text-white" : "border-[1.5px] border-bordure bg-white text-encre-900",
                )}
              >
                <span aria-hidden>{BOOSTERS[k].icon}</span>
                {BOOSTERS[k].label}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="text-corps-m text-encre-600">
            {BOOSTERS[kind].contents}
          </p>
        </fieldset>
        <Link href={href} className={cn(button.base, button.primary, button.l)}>
          <Mail className="size-[22px]" strokeWidth={2} />
          Dépouiller un booster
          <LinkHint />
        </Link>
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-0.5">
            <p className="text-libelle-l text-encre-900">
              {stock} booster{stock > 1 ? "s" : ""} en stock
            </p>
            <p className="text-corps-m text-encre-600">
              {nextAt ? <NextBoosterIn at={nextAt} /> : "Stock plein, minuteur en pause"}
            </p>
          </div>
          <Stock stock={stock} />
        </div>
      </div>
    </div>
  );
}
