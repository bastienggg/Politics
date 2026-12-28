"use client";

import { useSyncExternalStore } from "react";
import type { Rarity } from "@/generated/prisma/enums";

/*
 * Effets sonores du jeu, synthétisés avec Web Audio : aucun fichier à charger,
 * aucune licence à gérer. Les sons sont courts et discrets ; le joueur peut
 * les couper (préférence gardée sur l'appareil).
 */

export type Sound =
  | "tap"
  | "tear"
  | "rip"
  | "flip"
  | "rare"
  | "epic"
  | "legendary"
  | "coin"
  | "success"
  | "error";

const STORAGE_KEY = "politics:sons";
const listeners = new Set<() => void>();
let ctx: AudioContext | null = null;

function enabled() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(STORAGE_KEY) !== "off";
}

export function setSoundEnabled(on: boolean) {
  window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  listeners.forEach((l) => l());
  if (on) play("success");
}

/** Préférence « sons activés », synchronisée entre composants. */
export function useSoundEnabled() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    enabled,
    () => true,
  );
}

function audio() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  // iOS suspend le contexte tant qu'il n'y a pas eu de geste : on le relance à chaque son.
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

type Tone = { freq: number; at?: number; dur?: number; type?: OscillatorType; gain?: number; to?: number };

function tone(a: AudioContext, out: AudioNode, { freq, at = 0, dur = 0.12, type = "sine", gain = 0.18, to }: Tone) {
  const t = a.currentTime + at;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Bruit filtré : déchirure de l'enveloppe, frottement de carte. */
function noise(a: AudioContext, out: AudioNode, { at = 0, dur = 0.2, gain = 0.25, from = 1200, to = 4000 }) {
  const t = a.currentTime + at;
  const buffer = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = a.createBufferSource();
  src.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(out);
  src.start(t);
}

const NOTES = { C5: 523.25, E5: 659.25, G5: 783.99, C6: 1046.5, E6: 1318.5, G6: 1568 };

export function play(sound: Sound) {
  if (!enabled()) return;
  const a = audio();
  if (!a) return;
  const out = a.createGain();
  out.gain.value = 0.7;
  out.connect(a.destination);

  switch (sound) {
    case "tap":
      tone(a, out, { freq: 880, dur: 0.05, type: "triangle", gain: 0.08 });
      break;
    case "tear":
      noise(a, out, { dur: 0.35, gain: 0.35, from: 900, to: 5000 });
      tone(a, out, { freq: 220, to: 440, dur: 0.3, type: "triangle", gain: 0.06 });
      break;
    case "rip":
      noise(a, out, { dur: 0.07, gain: 0.22, from: 1400 + Math.random() * 900, to: 3600 });
      break;
    case "flip":
      noise(a, out, { dur: 0.09, gain: 0.18, from: 3000, to: 1500 });
      break;
    case "rare":
      noise(a, out, { dur: 0.09, gain: 0.18, from: 3000, to: 1500 });
      tone(a, out, { freq: NOTES.E5, at: 0.05, dur: 0.18, type: "triangle" });
      tone(a, out, { freq: NOTES.G5, at: 0.12, dur: 0.25, type: "triangle" });
      break;
    case "epic":
      noise(a, out, { dur: 0.09, gain: 0.18, from: 3000, to: 1500 });
      [NOTES.C5, NOTES.E5, NOTES.G5, NOTES.C6].forEach((f, i) =>
        tone(a, out, { freq: f, at: 0.05 + i * 0.07, dur: 0.3, type: "triangle", gain: 0.15 }),
      );
      break;
    case "legendary":
      noise(a, out, { dur: 0.6, gain: 0.12, from: 6000, to: 9000 });
      [NOTES.C5, NOTES.E5, NOTES.G5, NOTES.C6, NOTES.E6, NOTES.G6].forEach((f, i) =>
        tone(a, out, { freq: f, at: i * 0.08, dur: 0.6, type: "triangle", gain: 0.14 }),
      );
      tone(a, out, { freq: NOTES.C5 / 2, at: 0.45, dur: 0.9, type: "sine", gain: 0.2 });
      break;
    case "coin":
      tone(a, out, { freq: 987.77, dur: 0.08, type: "square", gain: 0.06 });
      tone(a, out, { freq: 1318.5, at: 0.08, dur: 0.25, type: "square", gain: 0.06 });
      break;
    case "success":
      tone(a, out, { freq: NOTES.G5, dur: 0.1, type: "triangle", gain: 0.12 });
      tone(a, out, { freq: NOTES.C6, at: 0.09, dur: 0.2, type: "triangle", gain: 0.12 });
      break;
    case "error":
      tone(a, out, { freq: 220, dur: 0.18, type: "sawtooth", gain: 0.05, to: 160 });
      break;
  }
}

/** Son joué en retournant une carte, selon sa rareté. */
export const REVEAL_SOUND: Record<Rarity, Sound> = {
  COMMUNE: "flip",
  RARE: "rare",
  EPIQUE: "epic",
  LEGENDAIRE: "legendary",
};
