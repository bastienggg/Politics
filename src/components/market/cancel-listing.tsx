"use client";

import { useState, useTransition } from "react";
import { cancelListingAction } from "@/lib/game/actions";
import { button } from "@/components/game/chrome";
import { useResetOnLeave } from "@/components/shared/use-sheet";
import { OFFLINE, safely } from "@/lib/safely";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";

/** Bouton « Retirer » d'une annonce en cours, avec confirmation. */
export function CancelListingButton({ id }: { id: string }) {
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  useResetOnLeave(() => setConfirm(false));

  if (!confirm) {
    return (
      <button type="button" onClick={() => setConfirm(true)} className={cn(button.base, button.secondary, "h-10 px-4 text-libelle-m")}>
        Retirer
      </button>
    );
  }
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await safely(() => cancelListingAction(id), { ok: false, message: OFFLINE });
            if (!r.ok) setError(r.message);
            else play("tap");
          })
        }
        className={cn(button.base, "h-10 bg-erreur px-4 text-libelle-m text-white")}
      >
        {pending ? "…" : "Confirmer"}
      </button>
      <button type="button" onClick={() => setConfirm(false)} className="px-3 py-2 text-libelle-s text-encre-600">
        Annuler
      </button>
      {error && <span className="text-corps-s text-erreur">{error}</span>}
    </div>
  );
}
