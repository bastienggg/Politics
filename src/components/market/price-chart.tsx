import { formatTokens } from "@/components/game/chrome";

type Stats = { sales: number; low: number; high: number; daily: { day: string; price: number }[] };

/** Cote sur 7 jours : courbe du prix moyen de vente par jour. */
export function PriceChart({ stats }: { stats: Stats }) {
  const W = 300;
  const H = 70;
  const pts = stats.daily;
  const min = Math.min(...pts.map((p) => p.price));
  const max = Math.max(...pts.map((p) => p.price));
  const x = (i: number) => (pts.length === 1 ? W / 2 : 6 + (i * (W - 12)) / (pts.length - 1));
  const y = (v: number) => (max === min ? H / 2 : 6 + ((max - v) * (H - 12)) / (max - min));
  const fmt = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

  return (
    <section className="flex flex-col gap-2 rounded-[20px] bg-white p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-libelle-l text-encre-900">Cote sur 7 jours</h2>
        {stats.sales > 0 && (
          <span className="text-corps-s text-encre-600">
            {stats.low === stats.high ? `${formatTokens(stats.low)} jetons` : `de ${formatTokens(stats.low)} à ${formatTokens(stats.high)}`}
          </span>
        )}
      </div>
      {stats.sales === 0 ? (
        <p className="text-corps-m text-encre-600">Aucune vente cette semaine : pas encore de cote.</p>
      ) : (
        <>
          <svg viewBox={`0 0 ${W} ${H}`} className="h-[70px] w-full" role="img" aria-label={`${stats.sales} ventes sur 7 jours`}>
            <polyline
              points={pts.map((p, i) => `${x(i)},${y(p.price)}`).join(" ")}
              fill="none"
              stroke="var(--color-tampon-500)"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <circle cx={x(pts.length - 1)} cy={y(pts[pts.length - 1].price)} r="5" fill="var(--color-tampon-500)" />
          </svg>
          <div className="flex justify-between text-corps-s text-encre-600">
            <span>{fmt(pts[0].day)}</span>
            <span>{pts.length > 1 ? fmt(pts[pts.length - 1].day) : ""}</span>
          </div>
        </>
      )}
    </section>
  );
}
