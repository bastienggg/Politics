"use client";

import { useEffect } from "react";
import { play, type Sound } from "@/lib/sound";

/** Joue un son à l'arrivée sur un écran (achat réussi, etc.). */
export function PlaySound({ sound }: { sound: Sound }) {
  useEffect(() => {
    play(sound);
  }, [sound]);
  return null;
}
