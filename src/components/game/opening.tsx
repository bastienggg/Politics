"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { openBoosterAction } from "@/lib/game/actions";
import { play } from "@/lib/sound";
import { BoosterEnvelope } from "./booster";

/** 10 Ouverture : glisser vers le haut ou toucher l'enveloppe. */
export function OpeningScreen({ stock }: { stock: number }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [lift, setLift] = useState(0);
  const startY = useRef<number | null>(null);
  // Le glissement puis le clic qui le suit ne doivent ouvrir qu'un seul booster.
  const busy = useRef(false);

  function open() {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    play("tear");
    startTransition(async () => {
      const res = await openBoosterAction();
      if (res?.error) {
        setError(res.error);
        play("error");
        busy.current = false;
      }
    });
  }

  return (
    <main className="flex flex-1 flex-col">
      <header className="flex items-center justify-between px-5 py-2">
        <span className="text-libelle-m text-kraft-300">
          {stock} booster{stock > 1 ? "s" : ""} en stock
        </span>
        <Link href="/boosters" aria-label="Fermer" className="flex size-11 items-center justify-center rounded-full bg-scene-2">
          <X className="size-[22px]" />
        </Link>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center gap-8 px-6">
        <button
          type="button"
          onClick={open}
          disabled={pending || stock === 0}
          aria-label="Ouvrir l’enveloppe"
          onPointerDown={(e) => {
            startY.current = e.clientY;
          }}
          onPointerMove={(e) => {
            if (startY.current !== null) setLift(Math.max(0, Math.min(120, startY.current - e.clientY)));
          }}
          onPointerUp={() => {
            if (lift > 80) open();
            startY.current = null;
            setLift(0);
          }}
          style={{ transform: `translateY(${-lift}px)` }}
          className="touch-none transition-transform duration-150 select-none disabled:opacity-100"
        >
          <BoosterEnvelope open={pending} className={pending ? "animate-pulse" : ""} />
        </button>
        <div className="flex flex-col items-center gap-1 text-center">
          {stock === 0 ? (
            <p className="text-titre-s">Aucun booster en stock</p>
          ) : (
            <>
              <p className="text-titre-s">{pending ? "Dépouillement…" : "Glisse vers le haut pour ouvrir"}</p>
              <p className="text-corps-m text-kraft-300">ou touche l’enveloppe</p>
            </>
          )}
          {error && (
            <p role="alert" className="mt-2 text-corps-m text-erreur-fond">
              {error}
            </p>
          )}
        </div>
      </div>
      <div style={{ height: "max(34px, env(safe-area-inset-bottom))" }} />
    </main>
  );
}
