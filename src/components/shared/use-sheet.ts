"use client";

import { type RefObject, useEffect, useEffectEvent, useLayoutEffect } from "react";

const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex='0']";

/**
 * Comportement commun des fenêtres : la page derrière ne défile plus, Échap
 * ferme, la touche Tab reste dans la fenêtre et le focus revient à sa place.
 */
export function useSheet(panel: RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  const close = useEffectEvent(onClose);

  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const { overflow, paddingRight } = root.style;
    // Compense la barre de défilement, pour que la page ne bouge pas.
    root.style.paddingRight = `${window.innerWidth - root.clientWidth}px`;
    root.style.overflow = "hidden";
    if (!panel.current?.contains(before)) panel.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = items[0];
      const last = items.at(-1);
      const now = document.activeElement;
      if (e.shiftKey && (now === first || now === panel.current)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && now === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      root.style.overflow = overflow;
      root.style.paddingRight = paddingRight;
      before?.focus?.({ preventScroll: true });
    };
  }, [open, panel]);
}

/** Next.js garde l'état des pages quittées : remet à zéro ce qui ne doit pas réapparaître au retour. */
export function useResetOnLeave(reset: () => void) {
  const run = useEffectEvent(reset);
  useLayoutEffect(() => () => run(), []);
}
