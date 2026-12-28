"use client";

import Link from "next/link";
import { WifiOff } from "lucide-react";
import { button } from "@/components/game/chrome";
import { cn } from "@/lib/utils";

/** Écran affiché quand une page n'a pas pu se charger. */
export function Crash({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto flex min-h-[70dvh] w-full max-w-[430px] flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="flex size-[86px] items-center justify-center rounded-full bg-white text-tampon-500">
        <WifiOff className="size-9" />
      </span>
      <h1 className="text-titre-l">La page n’a pas pu s’afficher</h1>
      <p className="text-corps-l opacity-80">Vérifie ta connexion, puis réessaie. Tes cartes et tes jetons sont en sécurité.</p>
      <button type="button" onClick={retry} className={cn(button.base, button.primary, button.l, "mt-2")}>
        Réessayer
      </button>
      <Link href="/boosters" className="py-2 text-libelle-l underline underline-offset-4">
        Retour aux boosters
      </Link>
    </main>
  );
}
