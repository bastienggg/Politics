"use client";

import { useEffect, useRef, useState } from "react";

const STEP = 48;

/**
 * Longues listes : dessine les premiers éléments, puis la suite à l'approche
 * du bas. Rend le nombre d'éléments à afficher et le repère à placer après la liste.
 */
export function useProgressive(total: number) {
  const [shown, setShown] = useState(STEP);
  const mark = useRef<HTMLDivElement>(null);
  const more = shown < total;

  useEffect(() => {
    if (!more || !mark.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown((n) => n + STEP), { rootMargin: "1200px" });
    io.observe(mark.current);
    return () => io.disconnect();
    // `shown` : après chaque ajout, on vérifie de nouveau si le repère est encore proche.
  }, [more, shown]);

  return { shown, mark: more ? <div ref={mark} aria-hidden className="h-px" /> : null };
}
