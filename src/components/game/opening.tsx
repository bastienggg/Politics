"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Pointer, X } from "lucide-react";
import type { BoosterKind } from "@/generated/prisma/enums";
import { openBoosterAction } from "@/lib/game/actions";
import { BOOSTERS } from "@/lib/game/config";
import { OFFLINE, safely } from "@/lib/safely";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { LinkHint } from "@/components/shared/link-hint";
import { BoosterEnvelope } from "./booster";

const W = 260;
const H = 340;
/** Hauteur de la ligne de déchirure et amplitude des dents du papier. */
const TEAR_Y = 44;
const TEETH = Array.from({ length: 27 }, (_, i) => ({ x: i * 10, y: TEAR_Y + [0, 5, -3, 4, -5, 2, -2][i % 7] }));
/** Distance à parcourir pour tout déchirer, un peu moins que la largeur de l'enveloppe. */
const REACH = 215;

const px = (points: { x: number; y: number }[]) => `polygon(${points.map((p) => `${p.x}px ${p.y}px`).join(", ")})`;

const BODY = px([...TEETH, { x: W, y: H }, { x: 0, y: H }]);

/** Morceau de la bande du haut compris entre deux abscisses, bord dentelé en bas. */
function strip(from: number, to: number) {
  const edge = TEETH.filter((t) => t.x > from && t.x < to).reverse();
  return px([{ x: from, y: 0 }, { x: to, y: 0 }, { x: to, y: TEAR_Y }, ...edge, { x: from, y: TEAR_Y }]);
}

/** 10 Ouverture : glisser sur le côté pour déchirer le haut de l'enveloppe. */
export function OpeningScreen({ stock, kind }: { stock: number; kind: BoosterKind }) {
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  /** Part déchirée, de 0 à 1. Le papier ne se recolle pas : elle ne fait qu'augmenter. */
  const [torn, setTorn] = useState(0);
  const [done, setDone] = useState(false);
  /** 1 : de gauche à droite, -1 : de droite à gauche. Fixé par le premier geste. */
  const [dir, setDir] = useState<1 | -1>(1);
  const progress = useRef(0);
  const direction = useRef<1 | -1 | 0>(0);
  const drag = useRef<{ x: number; base: number } | null>(null);
  // Un geste et un clic ne doivent ouvrir qu'un seul booster.
  const busy = useRef(false);
  const empty = stock === 0;

  function advance(next: number) {
    if (next <= progress.current) return;
    // Un petit bruit et une vibration à chaque cran de papier.
    if (Math.floor(next * 12) > Math.floor(progress.current * 12)) {
      play("rip");
      navigator.vibrate?.(8);
    }
    progress.current = Math.min(1, next);
    setTorn(progress.current);
    if (progress.current >= 1) finish();
  }

  function finish() {
    if (busy.current) return;
    busy.current = true;
    drag.current = null;
    setDone(true);
    setError(null);
    play("tear");
    startTransition(async () => {
      const res = await safely(() => openBoosterAction(kind), { error: OFFLINE });
      if (res?.error) {
        setError(res.error);
        play("error");
        busy.current = false;
        progress.current = 0;
        direction.current = 0;
        setTorn(0);
        setDone(false);
      }
    });
  }

  /** Sans glisser (clavier, lecteur d'écran, motricité) : la déchirure se joue toute seule. */
  function autoTear() {
    if (busy.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return advance(1);
    const from = progress.current;
    const start = performance.now();
    const frame = (now: number) => {
      if (busy.current) return;
      advance(from + (now - start) / 500);
      if (progress.current < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  const cut = torn * W;
  const [tornFrom, tornTo] = dir === 1 ? [0, cut] : [W - cut, W];
  const [restFrom, restTo] = dir === 1 ? [cut, W] : [0, W - cut];
  const pivot = dir === 1 ? cut : W - cut;

  return (
    <main className="flex flex-1 flex-col overflow-hidden">
      <header className="flex items-center justify-between px-5 py-2">
        <span className="text-libelle-m text-kraft-300">
          Booster {BOOSTERS[kind].label} · {stock} en stock
        </span>
        <Link href="/boosters" aria-label="Fermer" className="flex size-11 items-center justify-center rounded-full bg-scene-2">
          <X className="size-[22px]" />
          <LinkHint />
        </Link>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center gap-8 px-6">
        <div
          data-testid="booster"
          onPointerDown={(e) => {
            if (empty || busy.current || !e.isPrimary) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, base: progress.current };
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const dx = e.clientX - drag.current.x;
            if (direction.current === 0) {
              if (Math.abs(dx) < 6) return;
              direction.current = dx > 0 ? 1 : -1;
              setDir(direction.current);
            }
            advance(drag.current.base + (dx * direction.current) / REACH);
          }}
          onPointerUp={() => {
            const pulled = drag.current !== null;
            drag.current = null;
            // Presque au bout : le dernier morceau cède tout seul.
            if (pulled && progress.current > 0.7) autoTear();
          }}
          // À la souris, le navigateur croirait qu'on déplace l'image de l'enveloppe et couperait le geste.
          onDragStart={(e) => e.preventDefault()}
          onPointerCancel={() => {
            drag.current = null;
          }}
          className={cn("w-full touch-none py-6 select-none", !empty && !done && "cursor-grab active:cursor-grabbing")}
        >
          <div className="relative mx-auto" style={{ width: W, height: H }}>
            {/* Cartes qui dépassent une fois l'enveloppe ouverte. */}
            {["-rotate-8 bg-rarete-commune", "rotate-7 bg-rarete-rare", "bg-rarete-legendaire"].map((c, i) => (
              <div
                key={c}
                className={cn("absolute top-[52px] h-[250px] w-[176px] rounded-[14px] transition-transform duration-500", c)}
                style={{ left: 42, translate: `${(i - 1) * (done ? 34 : 0)}px ${done ? -96 - (i % 2) * 14 : 0}px` }}
              >
                <div className="absolute inset-2 rounded-[9px] bg-tampon-700" />
              </div>
            ))}
            <div className="absolute inset-0" style={{ clipPath: BODY }}>
              <BoosterEnvelope kind={kind} />
            </div>
            {torn < 1 && (
              <div className="absolute inset-0" style={{ clipPath: strip(restFrom, restTo) }}>
                <BoosterEnvelope kind={kind} />
              </div>
            )}
            {torn > 0 && (
              <div
                className={cn("absolute inset-0", done && "transition-all duration-500 ease-in")}
                style={{
                  transformOrigin: `${pivot}px ${TEAR_Y}px`,
                  transform: done
                    ? `translate(${dir * 170}px, -230px) rotate(${dir * 75}deg)`
                    : `translateY(${-torn * 10}px) rotate(${dir * (6 + torn * 16)}deg)`,
                  opacity: done ? 0 : 1,
                }}
              >
                <div className="size-full" style={{ clipPath: strip(tornFrom, tornTo) }}>
                  <BoosterEnvelope kind={kind} />
                </div>
              </div>
            )}
            {!empty && torn === 0 && (
              <>
                <div aria-hidden className="absolute inset-x-2 border-t-2 border-dashed border-encre-900/60" style={{ top: TEAR_Y }} />
                <Pointer
                  aria-hidden
                  className="absolute left-4 size-9 animate-[glisser_1.9s_ease-in-out_infinite] fill-white text-encre-900 motion-reduce:animate-none"
                  style={{ top: TEAR_Y - 2 }}
                />
              </>
            )}
          </div>
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          {empty ? (
            <p className="text-titre-s">Aucun booster en stock</p>
          ) : (
            <>
              <p className="text-titre-s">{done ? "Dépouillement…" : torn > 0 ? "Continue, ça vient !" : "Glisse sur le côté pour déchirer"}</p>
              <button type="button" onClick={autoTear} disabled={done} className="px-4 py-2.5 text-libelle-l text-kraft-300 underline-offset-4 hover:underline disabled:invisible">
                Ouvrir sans glisser
              </button>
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
