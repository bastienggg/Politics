"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import type { Era, PoliticalSide, Rarity } from "@/generated/prisma/enums";
import { ERAS, RARITIES, SIDES } from "@/lib/game/config";
import { cn } from "@/lib/utils";
import { button } from "./chrome";

export type Filters = {
  vue: "toutes" | "obtenues" | "manquantes";
  bord: PoliticalSide[];
  rarete: Rarity[];
  epoque: Era[];
  doublons: boolean;
};

export function filtersToQuery(f: Filters) {
  const q = new URLSearchParams();
  if (f.vue !== "toutes") q.set("vue", f.vue);
  if (f.bord.length) q.set("bord", f.bord.join(","));
  if (f.rarete.length) q.set("rarete", f.rarete.join(","));
  if (f.epoque.length) q.set("epoque", f.epoque.join(","));
  if (f.doublons) q.set("doublons", "1");
  const s = q.toString();
  return s ? `/collection?${s}` : "/collection";
}

const chip = (active: boolean) =>
  cn(
    "inline-flex h-10 shrink-0 items-center rounded-full px-4 text-libelle-m transition",
    active ? "bg-encre-900 text-white" : "border-[1.5px] border-bordure bg-white text-encre-900",
  );

/** Puces Toutes / Obtenues / Manquantes et feuille de filtres (écran 17). */
export function CollectionFilters({ filters }: { filters: Filters }) {
  const [open, setOpen] = useState(false);
  const active = filters.bord.length + filters.rarete.length + filters.epoque.length + (filters.doublons ? 1 : 0);

  return (
    <>
      <div className="-mx-6 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none]">
        <button type="button" onClick={() => setOpen(true)} aria-label="Filtres" className={cn(chip(active > 0), "relative w-10 justify-center px-0")}>
          <SlidersHorizontal className="size-5" />
          {active > 0 && (
            <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-tampon-500 text-[11px] text-white">
              {active}
            </span>
          )}
        </button>
        {(["toutes", "obtenues", "manquantes"] as const).map((vue) => (
          <Link key={vue} href={filtersToQuery({ ...filters, vue })} scroll={false} className={chip(filters.vue === vue)}>
            {vue[0].toUpperCase() + vue.slice(1)}
          </Link>
        ))}
      </div>
      {open && <FilterSheet initial={filters} onClose={() => setOpen(false)} />}
    </>
  );
}

function toggle<T>(list: T[], value: T) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

function FilterSheet({ initial, onClose }: { initial: Filters; onClose: () => void }) {
  const router = useRouter();
  const [f, setF] = useState(initial);

  function apply(next: Filters) {
    router.push(filtersToQuery(next), { scroll: false });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-encre-900/50" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Filtrer la collection"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-[430px] flex-col gap-5 overflow-y-auto rounded-t-[28px] bg-papier px-6 pt-5"
        style={{ paddingBottom: "max(24px, env(safe-area-inset-bottom))" }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-titre-l text-encre-900">Filtrer</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="flex size-10 items-center justify-center rounded-full bg-white">
            <X className="size-5" />
          </button>
        </div>
        <Group title="Bord politique">
          {(Object.keys(SIDES) as PoliticalSide[]).map((s) => (
            <button key={s} type="button" onClick={() => setF({ ...f, bord: toggle(f.bord, s) })} className={chip(f.bord.includes(s))}>
              {SIDES[s].label}
            </button>
          ))}
        </Group>
        <Group title="Rareté">
          {(Object.keys(RARITIES) as Rarity[]).map((r) => (
            <button key={r} type="button" onClick={() => setF({ ...f, rarete: toggle(f.rarete, r) })} className={chip(f.rarete.includes(r))}>
              {RARITIES[r].label}
            </button>
          ))}
        </Group>
        <Group title="Époque">
          {(Object.keys(ERAS) as Era[]).map((e) => (
            <button key={e} type="button" onClick={() => setF({ ...f, epoque: toggle(f.epoque, e) })} className={chip(f.epoque.includes(e))}>
              {ERAS[e].label}
            </button>
          ))}
        </Group>
        <label className="flex items-center justify-between rounded-[14px] bg-white px-4 py-3.5">
          <span className="text-libelle-l text-encre-900">Doublons seulement</span>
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
        <div className="flex flex-col items-center gap-2">
          <button type="button" onClick={() => apply(f)} className={cn(button.base, button.primary, button.l)}>
            Afficher les cartes
          </button>
          <button
            type="button"
            onClick={() => apply({ vue: f.vue, bord: [], rarete: [], epoque: [], doublons: false })}
            className="py-2 text-libelle-m text-tampon-500"
          >
            Réinitialiser
          </button>
        </div>
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2.5 text-libelle-s text-encre-600">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}
