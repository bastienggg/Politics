"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { CardMini } from "@/components/game/card-mini";
import { button, cardGrid } from "@/components/game/chrome";
import type { MiniCard } from "@/lib/game/cards";
import { saveShowcaseAction } from "@/lib/social/actions";
import { useProgressive } from "@/components/shared/progressive";
import { OFFLINE, safely } from "@/lib/safely";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";

/** Sans accents ni majuscules : « melenchon » trouve Mélenchon. */
const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Choix des cartes de la vitrine : toucher pour ajouter, retoucher pour retirer. */
export function ShowcaseEditor({ cards, initial, max }: { cards: MiniCard[]; initial: string[]; max: number }) {
  const router = useRouter();
  const [picked, setPicked] = useState(initial);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [pending, start] = useTransition();
  const byId = new Map(cards.map((c) => [c.id, c]));
  const q = fold(query.trim());
  const list = q ? cards.filter((c) => fold(c.name).includes(q)) : cards;
  const { shown, mark } = useProgressive(list.length);

  function toggle(id: string) {
    setMessage(undefined);
    if (picked.includes(id)) {
      setPicked(picked.filter((p) => p !== id));
      play("tap");
    } else if (picked.length < max) {
      setPicked([...picked, id]);
      play("flip");
    } else {
      setMessage({ ok: false, text: `${max} cartes au plus : retire-en une d’abord.` });
      play("error");
    }
  }

  function save() {
    start(async () => {
      const r = await safely(() => saveShowcaseAction(picked), { ok: false, message: OFFLINE });
      setMessage({ ok: !!r.ok, text: r.message ?? "" });
      play(r.ok ? "success" : "error");
      if (r.ok) router.push("/profil");
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-2.5 rounded-[20px] bg-white p-4">
        <p className="text-libelle-s text-encre-600">
          Ta vitrine · {picked.length}/{max}
        </p>
        <ol className="grid grid-cols-6 justify-items-center gap-1.5 max-[359px]:[zoom:0.8]">
          {Array.from({ length: max }, (_, i) => {
            const card = byId.get(picked[i] ?? "");
            return (
              <li key={i}>
                {card ? (
                  <button type="button" onClick={() => toggle(card.id)} aria-label={`Retirer ${card.name}`}>
                    <CardMini card={card} width={46} />
                  </button>
                ) : (
                  <span className="flex h-[64px] w-[46px] items-center justify-center rounded-[6px] border border-dashed border-encre-400 bg-creux text-libelle-xs text-encre-400">
                    {i + 1}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <label className="flex items-center gap-2 rounded-[14px] bg-white px-4 py-3">
        <Search className="size-5 text-encre-600" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Chercher une carte"
          className="min-w-0 flex-1 bg-transparent text-corps-m text-encre-900 outline-none placeholder:text-encre-400"
        />
      </label>

      {cards.length === 0 ? (
        <p className="text-center text-corps-m text-encre-600">Ouvre des boosters pour remplir ta vitrine.</p>
      ) : (
        <ul className={cardGrid}>
          {list.slice(0, shown).map((card) => {
            const rank = picked.indexOf(card.id);
            return (
              <li key={card.id}>
                <button type="button" aria-pressed={rank >= 0} onClick={() => toggle(card.id)} className="relative block">
                  <CardMini card={card} width={104} className={cn(rank >= 0 && "opacity-60")} />
                  {rank >= 0 && (
                    <span className="absolute top-1/3 left-1/2 flex size-9 -translate-x-1/2 items-center justify-center rounded-full bg-tampon-500 text-libelle-l text-white ring-4 ring-white">
                      {rank + 1}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {mark}
      {q && list.length === 0 && <p className="text-center text-corps-m text-encre-600">Aucune de tes cartes ne correspond.</p>}

      <div
        className="sticky bottom-[70px] -mx-6 lg:bottom-0 flex flex-col items-center gap-1 bg-papier/95 px-6 pt-3 pb-5 lg:pb-3 backdrop-blur"
      >
        {message && (
          <p role="status" className={cn("text-corps-s", message.ok ? "text-succes" : "text-erreur")}>
            {message.text}
          </p>
        )}
        <button type="button" onClick={save} disabled={pending} className={cn(button.base, button.primary, button.l)}>
          {pending ? "Enregistrement…" : "Enregistrer ma vitrine"}
        </button>
      </div>
    </div>
  );
}
