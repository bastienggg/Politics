"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Sparkles, X } from "lucide-react";
import { dismissNewsAction } from "@/lib/game/actions";
import { cn } from "@/lib/utils";
import { button } from "./chrome";

const KEY = "politics:nouveautes";
const noop = () => () => {};

/**
 * Nouveautés de la mise à jour, montrées une seule fois. La fermeture est
 * enregistrée sur le compte, et sur l'appareil au cas où le réseau manquerait.
 */
export function NewsModal({ id, title, text }: { id: string; title: string; text: string[] }) {
  const [closed, setClosed] = useState(false);
  // Côté serveur, on suppose l'annonce déjà vue : elle n'apparaît qu'une fois l'appareil interrogé.
  const seenHere = useSyncExternalStore(noop, () => window.localStorage.getItem(KEY) === id, () => true);
  const ok = useRef<HTMLButtonElement>(null);
  const visible = !closed && !seenHere;

  function close() {
    window.localStorage.setItem(KEY, id);
    setClosed(true);
    void dismissNewsAction().catch(() => {});
  }

  useEffect(() => {
    if (!visible) return;
    ok.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `close` ne dépend que de `id`
  }, [visible, id]);

  if (!visible) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-encre-900/60 p-6" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="nouveautes-titre"
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[85dvh] w-full max-w-[400px] animate-in flex-col gap-3 overflow-y-auto rounded-[28px] bg-papier p-6 shadow-2xl duration-300 fade-in zoom-in-95"
      >
        <button
          type="button"
          onClick={close}
          aria-label="Fermer"
          className="absolute top-4 right-4 flex size-10 items-center justify-center rounded-full bg-white text-encre-900"
        >
          <X className="size-5" />
        </button>
        <span className="flex size-12 items-center justify-center rounded-full bg-kraft-300 text-encre-900">
          <Sparkles className="size-6" />
        </span>
        <h2 id="nouveautes-titre" className="text-titre-l text-encre-900">
          {title}
        </h2>
        {text.map((t) => (
          <p key={t} className="text-corps-l text-encre-600">
            {t}
          </p>
        ))}
        <button ref={ok} type="button" onClick={close} className={cn(button.base, button.primary, button.l, "mt-2")}>
          C’est parti
        </button>
      </div>
    </div>,
    document.body,
  );
}
