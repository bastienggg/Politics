"use client";

import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { setWishedAction } from "@/lib/game/actions";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { button } from "./chrome";

/** Ajoute ou retire une carte de la wishlist : bouton large ou simple cœur. */
export function WishButton({ id, name, wished: initial, compact = false }: { id: string; name: string; wished: boolean; compact?: boolean }) {
  const [wished, setWished] = useState(initial);
  // La page a relu la wishlist : le cœur suit.
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setWished(initial);
  }
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function toggle() {
    const next = !wished;
    setWished(next);
    setError(undefined);
    play(next ? "success" : "tap");
    start(async () => {
      const r = await setWishedAction(id, next).catch(() => ({ ok: false, message: "Connexion perdue. Réessaie." }));
      if (!r.ok) {
        setWished(!next);
        setError(r.message);
        play("error");
      }
    });
  }

  const label = wished ? "Retirer de ma wishlist" : "Ajouter à ma wishlist";
  return (
    <div className={cn("flex flex-col items-center gap-1", !compact && "w-full")}>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={wished}
        aria-label={compact ? `${label} : ${name}` : undefined}
        className={compact ? "flex size-11 items-center justify-center rounded-full bg-papier text-tampon-500" : cn(button.base, button.secondary, button.l)}
      >
        <Heart className={cn("size-5", wished && "fill-bord-gauche text-bord-gauche")} />
        {!compact && label}
      </button>
      {error && (
        <p role="alert" className="text-corps-s text-erreur">
          {error}
        </p>
      )}
    </div>
  );
}
