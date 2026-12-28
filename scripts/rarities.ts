/**
 * Recalcule la rareté de toutes les cartes : plus une personnalité est connue,
 * plus sa carte est rare. La notoriété mêle les visites de sa page sur
 * Wikipédia en français (60 derniers jours) et le nombre de langues qui lui
 * consacrent un article, pour ne pas dépendre seulement de l'actualité.
 *
 *   npm run seed:rarities                 relit les visites (5 minutes)
 *   npm run seed:rarities -- --sans-relire  réutilise celles des fichiers
 *
 * Met à jour les fichiers de prisma/seed et écrit à côté rarities.sql, à placer
 * dans une migration : le seed ne change jamais la rareté d'une carte déjà en jeu.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SEED = join(__dirname, "..", "prisma", "seed");
const UA = "politics-seed/1.0 (seed script)";
type Row = { slug: string; name: string; wikipediaUrl: string | null; rarity: string; notoriety: number; views?: number };

/** Part des figures dans chaque rareté. Les élus sont jugés sur les mêmes seuils de visites. */
const SHARE = { LEGENDAIRE: 0.1, EPIQUE: 0.2, RARE: 0.3 };
/** Dans une série d'élus peu connus, les plus suivis montent quand même d'un cran. */
const FLOOR = { EPIQUE: 0.05, RARE: 0.25 };
const ORDER = ["COMMUNE", "RARE", "EPIQUE", "LEGENDAIRE"];

/** Poids de la renommée durable (langues) face aux visites récentes. */
const score = (r: Row) => Math.log(r.views! + 1) + 0.8 * Math.log(r.notoriety + 1);

type Page = { title: string; pageviews?: Record<string, number | null> };

/** Visites sur 60 jours (le maximum fourni par l'API), par titre d'article. */
async function readViews(titles: string[]) {
  const out = new Map<string, number>();
  let next: Record<string, string> | undefined = {};
  while (next) {
    const url = new URL("https://fr.wikipedia.org/w/api.php");
    const params = { action: "query", prop: "pageviews", pvipdays: "60", format: "json", formatversion: "2", titles: titles.join("|"), ...next };
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    let res = await fetch(url, { headers: { "User-Agent": UA } });
    for (let attempt = 1; !res.ok && attempt < 8; attempt++) {
      await new Promise((r) => setTimeout(r, 5000 * attempt));
      res = await fetch(url, { headers: { "User-Agent": UA } });
    }
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    const data = (await res.json()) as { continue?: Record<string, string>; query: { pages: Page[] } };
    for (const p of data.query.pages) {
      if (p.pageviews) out.set(p.title, Object.values(p.pageviews).reduce<number>((s, v) => s + (v ?? 0), 0));
    }
    next = data.continue;
    await new Promise((r) => setTimeout(r, 400));
  }
  return out;
}

const titleOf = (r: Row) => (r.wikipediaUrl ? decodeURIComponent(r.wikipediaUrl.split("/wiki/")[1]).replace(/_/g, " ") : null);

async function main() {
  const sets = ["personalities.json", "deputes.json", "maires.json"]
    .filter((f) => existsSync(join(SEED, f)))
    .map((f) => ({ file: f, rows: JSON.parse(readFileSync(join(SEED, f), "utf8")) as Row[] }));
  const all = sets.flatMap((s) => s.rows);
  if (!process.argv.includes("--sans-relire")) {
    const titles = [...new Set(all.map(titleOf).filter((t) => t !== null))];
    const seen = new Map<string, number>();
    for (let i = 0; i < titles.length; i += 20) {
      for (const [t, v] of await readViews(titles.slice(i, i + 20))) seen.set(t, v);
    }
    const silent = titles.filter((t) => !seen.has(t));
    if (silent.length) console.warn("Sans mesure :", silent.join(", "));
    for (const r of all) r.views = seen.get(titleOf(r) ?? "") ?? 0;
  }

  const figures = sets[0].rows.map(score).sort((a, b) => b - a);
  const at = (share: number) => figures[Math.round(figures.length * share) - 1];
  const min = {
    LEGENDAIRE: at(SHARE.LEGENDAIRE),
    EPIQUE: at(SHARE.LEGENDAIRE + SHARE.EPIQUE),
    RARE: at(SHARE.LEGENDAIRE + SHARE.EPIQUE + SHARE.RARE),
  };
  console.log("Seuils :", min);

  const changed: Record<string, string[]> = {};
  for (const { file, rows } of sets) {
    const before = new Map(rows.map((r) => [r.slug, r.rarity]));
    [...rows].sort((a, b) => score(b) - score(a)).forEach((r, i) => {
      const v = score(r);
      let level = v >= min.LEGENDAIRE ? 3 : v >= min.EPIQUE ? 2 : v >= min.RARE ? 1 : 0;
      if (file !== "personalities.json") level = Math.max(level, i < rows.length * FLOOR.EPIQUE ? 2 : i < rows.length * FLOOR.RARE ? 1 : 0);
      r.rarity = ORDER[level];
    });
    if (file === "personalities.json") for (const r of rows) if (before.get(r.slug) !== r.rarity) (changed[r.rarity] ??= []).push(r.slug);
    const indent = file === "personalities.json" ? 2 : 1;
    writeFileSync(join(SEED, file), JSON.stringify(rows, null, indent) + "\n");
    for (const rarity of [...ORDER].reverse()) {
      const names = rows.filter((r) => r.rarity === rarity).sort((a, b) => score(b) - score(a)).map((r) => r.name);
      console.log(`${file} ${rarity} (${names.length}) : ${names.slice(0, 34).join(", ")}`);
    }
  }
  writeFileSync(
    join(SEED, "rarities.sql"),
    Object.entries(changed).map(([rarity, slugs]) => `UPDATE "Personality" SET rarity = '${rarity}' WHERE slug IN (${slugs.map((s) => `'${s}'`).join(", ")});`).join("\n") + "\n",
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
