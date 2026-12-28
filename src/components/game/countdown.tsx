"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Hemicycle } from "./hemicycle";

const pad = (n: number) => String(n).padStart(2, "0");

function useRemaining(target: number) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    // Heure lue côté client seulement, pour éviter un écart d'hydratation.
    const first = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);
  return now === null ? null : Math.max(0, target - now);
}

/** Recharge la page quand le minuteur arrive à zéro (le serveur attribue le booster). */
function useRefreshAtZero(remaining: number | null) {
  const router = useRouter();
  useEffect(() => {
    if (remaining !== 0) return;
    router.refresh();
    // L'horloge du téléphone peut avancer sur celle du serveur : on redemande jusqu'au booster.
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [remaining, router]);
}

/** « Prochain dans 1 h 26 min ». */
export function NextBoosterIn({ at }: { at: string }) {
  const remaining = useRemaining(new Date(at).getTime());
  useRefreshAtZero(remaining);
  if (remaining === null) return <>&nbsp;</>;
  const min = Math.ceil(remaining / 60_000);
  const h = Math.floor(min / 60);
  return <>Prochain dans {h > 0 ? `${h} h ${pad(min % 60)} min` : `${min} min`}</>;
}

/** Panneau « avant ton prochain booster » : hémicycle qui se remplit et compte à rebours. */
export function BoosterTimer({ at, intervalMs }: { at: string; intervalMs: number }) {
  const target = new Date(at).getTime();
  const remaining = useRemaining(target);
  useRefreshAtZero(remaining);
  const progress = remaining === null ? 0 : 1 - remaining / intervalMs;
  const seats = 60;
  const filled = Math.round(progress * seats);
  const s = Math.floor((remaining ?? intervalMs) / 1000);
  return (
    <div className="flex flex-col items-center gap-1 rounded-[20px] bg-white px-6 pt-6 pb-5">
      <Hemicycle
        seats={Array.from({ length: seats }, (_, i) => ({ side: "CENTRE", owned: i < filled }))}
        fill="#5b34c4"
        className="w-[230px]"
      />
      <p className="mt-2 font-affiche text-[56px] leading-[0.92] font-extrabold tabular-nums text-encre-900" role="timer">
        {remaining === null ? "–:––:––" : `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`}
      </p>
      <p className="text-corps-m text-encre-600">avant ton prochain booster</p>
    </div>
  );
}
