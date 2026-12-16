"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

/** Bouton retour qui revient à la page précédente (ou à l'accueil sans historique). */
export function HistoryBack() {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Retour"
      onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-encre-900"
    >
      <ChevronLeft className="size-[22px]" strokeWidth={1.83} />
    </button>
  );
}
