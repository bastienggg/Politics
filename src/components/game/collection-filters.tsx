"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import type {
  Country,
  Era,
  PoliticalSide,
  Rarity,
} from "@/generated/prisma/enums";
import { COUNTRIES, ERAS, RARITIES, SIDES } from "@/lib/game/config";
import {
  type FilterableCard,
  type Filters,
  filtersToQuery,
  matches,
} from "@/lib/game/filters";
import { LinkHint } from "@/components/shared/link-hint";
import { useResetOnLeave, useSheet } from "@/components/shared/use-sheet";
import { cn } from "@/lib/utils";
import { button } from "./chrome";

const chip = (active: boolean) =>
  cn(
    "inline-flex h-10 shrink-0 items-center rounded-full px-4 text-libelle-m transition lg:px-3.5",
    active
      ? "bg-encre-900 text-white"
      : "border-[1.5px] border-bordure bg-white text-encre-900",
  );

/** Puces Toutes / Obtenues / Manquantes et feuille de filtres (écran 17). */
export function CollectionFilters({
  filters,
  cards,
}: {
  filters: Filters;
  cards: FilterableCard[];
}) {
  const [open, setOpen] = useState(false);
  useResetOnLeave(() => setOpen(false));
  const active =
    filters.bord.length +
    filters.rarete.length +
    filters.epoque.length +
    filters.pays.length +
    (filters.doublons ? 1 : 0);

  return (
    <>
      <div className="-mx-6 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:gap-1.5 lg:px-0">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Filtres"
          className={cn(chip(active > 0), "relative w-10 justify-center px-0 lg:px-0")}
        >
          <SlidersHorizontal className="size-5" />
          {active > 0 && (
            <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-tampon-500 text-[11px] text-white">
              {active}
            </span>
          )}
        </button>
        {(["toutes", "obtenues", "manquantes"] as const).map((vue) => (
          <Link
            key={vue}
            href={filtersToQuery({ ...filters, vue })}
            scroll={false}
            className={chip(filters.vue === vue)}
          >
            {vue[0].toUpperCase() + vue.slice(1)}
            <LinkHint />
          </Link>
        ))}
      </div>
      {open && (
        <FilterSheet
          initial={filters}
          cards={cards}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function toggle<T>(list: T[], value: T) {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : [...list, value];
}

function FilterSheet({
  initial,
  cards,
  onClose,
}: {
  initial: Filters;
  cards: FilterableCard[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const count = cards.filter((c) => matches(f, c)).length;

  function apply(next: Filters) {
    router.push(filtersToQuery(next), { scroll: false });
    onClose();
  }

  const panel = useRef<HTMLDivElement>(null);
  useSheet(panel, true, onClose);

  // Rendue à la racine du document : la colonne collante de l'ordinateur ne doit pas la contenir.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-encre-900/50 lg:items-center lg:p-6"
      onClick={onClose}
    >
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Filtrer la collection"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-[430px] flex-col rounded-t-[28px] bg-papier outline-none md:max-w-[520px] lg:max-h-[85dvh] lg:rounded-[28px] lg:shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2 className="text-titre-l text-encre-900">Filtrer</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex size-10 items-center justify-center rounded-full bg-white"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-6 pb-4">
          {f.serie === "FIGURES" && <Group title="Pays">
            {(Object.keys(COUNTRIES) as Country[]).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={f.pays.includes(c)}
                onClick={() => setF({ ...f, pays: toggle(f.pays, c) })}
                className={chip(f.pays.includes(c))}
              >
                {COUNTRIES[c].flag} {COUNTRIES[c].label}
              </button>
            ))}
          </Group>}
          <Group title="Bord politique">
            {(Object.keys(SIDES) as PoliticalSide[]).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={f.bord.includes(s)}
                onClick={() => setF({ ...f, bord: toggle(f.bord, s) })}
                className={chip(f.bord.includes(s))}
              >
                {SIDES[s].label}
              </button>
            ))}
          </Group>
          <Group title="Rareté">
            {(Object.keys(RARITIES) as Rarity[]).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={f.rarete.includes(r)}
                onClick={() => setF({ ...f, rarete: toggle(f.rarete, r) })}
                className={chip(f.rarete.includes(r))}
              >
                {RARITIES[r].label}
              </button>
            ))}
          </Group>
          {f.serie === "FIGURES" && <Group title="Époque">
            {(Object.keys(ERAS) as Era[]).map((e) => (
              <button
                key={e}
                type="button"
                aria-pressed={f.epoque.includes(e)}
                onClick={() => setF({ ...f, epoque: toggle(f.epoque, e) })}
                className={chip(f.epoque.includes(e))}
              >
                {ERAS[e].label}{" "}
                <span className="ml-1 opacity-70">({ERAS[e].period})</span>
              </button>
            ))}
          </Group>}
          <label className="flex items-center justify-between rounded-[14px] bg-white px-4 py-3.5">
            <span className="text-libelle-l text-encre-900">
              Doublons seulement
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={f.doublons}
              onChange={(e) => setF({ ...f, doublons: e.target.checked })}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "relative h-7 w-12 rounded-full transition after:absolute after:top-0.5 after:left-0.5 after:size-6 after:rounded-full after:bg-white after:transition peer-focus-visible:ring-2 peer-focus-visible:ring-tampon-500/50",
                f.doublons ? "bg-tampon-500 after:translate-x-5" : "bg-creux",
              )}
            />
          </label>
        </div>
        <div
          className="flex flex-col items-center gap-1 border-t border-bordure px-6 pt-3"
          style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}
        >
          <button
            type="button"
            onClick={() => apply(f)}
            disabled={count === 0}
            className={cn(button.base, button.primary, button.l)}
          >
            {count === 0
              ? "Aucune carte"
              : `Afficher ${count} carte${count > 1 ? "s" : ""}`}
          </button>
          <button
            type="button"
            onClick={() =>
              apply({
                serie: f.serie,
                vue: f.vue,
                bord: [],
                rarete: [],
                epoque: [],
                pays: [],
                doublons: false,
              })
            }
            className="py-2 text-libelle-m text-tampon-500"
          >
            Réinitialiser
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Group({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2.5 text-libelle-s text-encre-600">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}
