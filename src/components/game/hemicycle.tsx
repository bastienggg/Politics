import type { PoliticalSide } from "@/generated/prisma/enums";
import { SIDE_FILL } from "./card";

export type Seat = { side: PoliticalSide; owned: boolean };

const INNER = 0.42;

const rowsFor = (count: number) => (count > 400 ? 14 : count > 80 ? 8 : 6);

/** Positions des sièges, de gauche à droite, pour `count` sièges. */
function layout(count: number) {
  const ROWS = rowsFor(count);
  const radii = Array.from({ length: ROWS }, (_, i) => INNER + ((1 - INNER) * i) / (ROWS - 1));
  const total = radii.reduce((a, b) => a + b, 0);
  const perRow = radii.map((r) => Math.max(2, Math.round((count * r) / total)));
  // Ajuste la dernière rangée pour tomber pile sur le nombre de sièges.
  perRow[ROWS - 1] += count - perRow.reduce((a, b) => a + b, 0);

  const seats: { x: number; y: number; angle: number; row: number }[] = [];
  radii.forEach((r, row) => {
    const n = perRow[row];
    for (let k = 0; k < n; k++) {
      const angle = Math.PI * (1 - k / (n - 1));
      // Arrondi : serveur et navigateur doivent produire exactement le même SVG.
      const round = (v: number) => Math.round(v * 1_000) / 1_000;
      seats.push({ x: round(r * Math.cos(angle)), y: round(r * Math.sin(angle)), angle, row });
    }
  });
  seats.sort((a, b) => b.angle - a.angle || b.row - a.row);
  return seats;
}

/**
 * Hémicycle de la collection : un siège par personnalité, coloré selon son
 * bord, pâle tant que la carte n'est pas obtenue.
 */
export function Hemicycle({
  seats,
  className,
  label,
  fill,
}: {
  seats: Seat[];
  className?: string;
  label?: string;
  /** Couleur unique des sièges occupés (minuteur), sinon celle du bord. */
  fill?: string;
}) {
  // Une série vide (ou presque) a moins de cartes que de rangées.
  const points = layout(seats.length).slice(0, seats.length);
  // Rayon d'un siège : 40 % de l'écart entre deux rangées.
  const rows = rowsFor(seats.length);
  const dot = Math.round(((1 - INNER) / (rows - 1)) * 0.4 * 10_000) / 10_000;
  // Un seul tracé par couleur : des points ronds, bien plus légers qu'un cercle par siège.
  const paths = new Map<string, string>();
  points.forEach((p, i) => {
    const color = seats[i].owned ? (fill ?? SIDE_FILL[seats[i].side]) : "#ddd8ea";
    paths.set(color, `${paths.get(color) ?? ""}M${p.x} ${-p.y}h0`);
  });
  return (
    <svg viewBox="-1.07 -1.07 2.14 1.14" className={className} role="img" aria-label={label}>
      {[...paths].map(([color, d]) => (
        <path key={color} d={d} stroke={color} strokeWidth={dot * 2} strokeLinecap="round" />
      ))}
    </svg>
  );
}
