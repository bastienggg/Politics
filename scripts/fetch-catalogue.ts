/**
 * Récupère les données des personnalités du catalogue depuis Wikipédia,
 * Wikidata et Wikimedia Commons, puis écrit prisma/seed/personalities.json.
 *
 *   npm run seed:fetch
 *
 *   npm run seed:fetch -- --international
 *     ajoute seulement les cartes étrangères (prisma/seed/international.ts)
 *     au fichier, sans toucher aux cartes françaises déjà présentes.
 *
 * Le fichier JSON est versionné : le seed ne dépend donc pas du réseau.
 * Relancer ce script seulement pour rafraîchir les données.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { join } from "node:path";
import { CATALOGUE, FORCED_RARITY, RARITY_QUOTAS, type CatalogueEntry } from "../prisma/seed/catalogue";
import { INTERNATIONAL, type InternationalEntry } from "../prisma/seed/international";
import { slugify } from "../src/lib/admin/schemas";

const INTL = process.argv.includes("--international");
const ENTRIES: (CatalogueEntry | InternationalEntry)[] = INTL ? INTERNATIONAL : CATALOGUE;

const UA = "politics-seed/1.0 (seed script)";
const OUT = join(__dirname, "..", "prisma", "seed", "personalities.json");
/** Les photos sont copiées dans public/cartes : pas de dépendance à Wikimedia en production. */
const IMG_DIR = join(__dirname, "..", "public", "cartes");

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- réponses JSON des API Wikimedia
type Json = Record<string, any>;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get(url: string, params: Record<string, string>): Promise<Json> {
  const u = new URL(url);
  for (const [k, v] of Object.entries({ format: "json", formatversion: "2", ...params })) u.searchParams.set(k, v);
  for (let attempt = 1; ; attempt++) {
    await sleep(700); // reste poli avec les API Wikimedia
    const res = await fetch(u, { headers: { "User-Agent": UA, "Api-User-Agent": UA } });
    if (res.ok) return res.json();
    if (attempt >= 6 || (res.status !== 429 && res.status < 500)) throw new Error(`${res.status} ${u}`);
    const retry = Number(res.headers.get("retry-after")) || 5 * attempt;
    console.warn(`… ${res.status}, nouvel essai dans ${retry} s`);
    await sleep(retry * 1000);
  }
}

const chunk = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
const stripHtml = (s = "") => s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/\s+/g, " ").trim();
const year = (claim: Json | undefined): number | null => {
  const t = claim?.mainsnak?.datavalue?.value?.time ?? claim?.datavalue?.value?.time;
  const m = typeof t === "string" ? /^([+-]\d+)-/.exec(t) : null;
  return m ? Number(m[1]) : null;
};
const best = (claims: Json[] = []) => claims.find((c) => c.rank === "preferred") ?? claims.find((c) => c.rank !== "deprecated");

/** Garde 2 ou 3 phrases du résumé Wikipédia, 600 caractères au plus. */
function shortBio(extract: string): string {
  let clean = extract;
  for (let prev = ""; prev !== clean; ) {
    prev = clean;
    clean = clean.replace(/\s*\([^()]*\)/g, "");
  }
  clean = clean.replace(/\s+([,.;:])/g, "$1").replace(/\s+/g, " ").trim();
  const sentences = clean.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [clean];
  let out = "";
  for (const s of sentences) {
    if ((out + s).length > 600 && out) break;
    out += s;
    if (out.length > 350) break;
  }
  return out.trim().slice(0, 1200);
}

/** « Député européen ou députée européenne » → forme selon le genre. */
function positionTitle(label: string, female: boolean): string | null {
  let t = label;
  const m = /^(.+?) ou (.+)$/.exec(t);
  if (m) t = female ? m[2] : m[1];
  t = t.replace(/^ministère\b/i, "Ministre").replace(/^Ministre de l'Intérieur$/, "Ministre de l'Intérieur");
  t = t.charAt(0).toUpperCase() + t.slice(1);
  if (female && !m) {
    t = t.replace(/^Président\b/, "Présidente").replace(/^Député\b/, "Députée").replace(/^Sénateur\b/, "Sénatrice").replace(/^Conseiller\b/, "Conseillère");
  }
  if (/Co-prince|Assemblée parlementaire du Conseil de l'Europe/.test(t)) return null;
  // Les intitulés trop vagues n'apprennent rien au joueur.
  if (/^(Président|Présidente|Membre|Secrétaire général|Secrétaire générale|Maire|Conseiller|Conseillère)$/.test(t)) return null;
  return t;
}

/** Importance d'une fonction, pour choisir les étapes de carrière à afficher. */
function weight(label: string): number {
  const l = label.toLowerCase();
  if (l.includes("président de la république")) return 10;
  if (l.includes("premier ministre") || l.includes("président du conseil")) return 9;
  if (l.includes("ministre") || l.includes("garde des sceaux") || l.includes("secrétaire d'état")) return 7;
  if (l.includes("président")) return 6;
  if (l.includes("maire")) return 4;
  if (l.includes("député") || l.includes("sénateur") || l.includes("membre")) return 3;
  return 2;
}

async function main() {
  // 1. Wikipédia : titre canonique, identifiant Wikidata, résumé.
  const wiki = new Map<string, { title: string; qid: string; extract: string; url: string }>();
  for (const part of chunk(ENTRIES, 20)) {
    const r = await get("https://fr.wikipedia.org/w/api.php", {
      action: "query", redirects: "1", prop: "pageprops|extracts|info", inprop: "url",
      ppprop: "wikibase_item", exintro: "1", explaintext: "1", exlimit: "max",
      titles: part.map((e) => e.title).join("|"),
    });
    const alias = new Map<string, string>();
    for (const n of r.query.normalized ?? []) alias.set(n.from, n.to);
    for (const n of r.query.redirects ?? []) alias.set(n.from, n.to);
    const pages = new Map<string, Json>((r.query.pages ?? []).map((p: Json) => [p.title, p]));
    for (const e of part) {
      let t = e.title;
      for (let i = 0; i < 3 && alias.has(t); i++) t = alias.get(t)!;
      const p = pages.get(t);
      if (!p || p.missing || !p.pageprops?.wikibase_item) throw new Error(`Article introuvable : ${e.title}`);
      wiki.set(e.title, { title: p.title, qid: p.pageprops.wikibase_item, extract: p.extract ?? "", url: p.fullurl });
    }
  }

  // 2. Wikidata : dates, image, notoriété, fonctions occupées.
  const entities = new Map<string, Json>();
  for (const part of chunk([...wiki.values()].map((w) => w.qid), 50)) {
    const r = await get("https://www.wikidata.org/w/api.php", {
      action: "wbgetentities", ids: part.join("|"), props: "claims|sitelinks|descriptions", languages: "fr",
    });
    for (const [id, ent] of Object.entries<Json>(r.entities)) entities.set(id, ent);
  }

  // Libellés des fonctions (P39).
  const positionIds = new Set<string>();
  for (const ent of entities.values()) for (const c of ent.claims.P39 ?? []) if (c.mainsnak?.datavalue) positionIds.add(c.mainsnak.datavalue.value.id);
  const labels = new Map<string, string>();
  for (const part of chunk([...positionIds], 50)) {
    const r = await get("https://www.wikidata.org/w/api.php", { action: "wbgetentities", ids: part.join("|"), props: "labels", languages: "fr" });
    for (const [id, ent] of Object.entries<Json>(r.entities)) if (ent.labels?.fr) labels.set(id, ent.labels.fr.value);
  }

  // 3. Commons : vignette, auteur, licence.
  const files = new Map<string, string>(); // qid → nom de fichier
  for (const [qid, ent] of entities) {
    const f = best(ent.claims.P18)?.mainsnak?.datavalue?.value;
    if (f) files.set(qid, `File:${f}`);
  }
  const images = new Map<string, { url: string; credit: string; license: string }>();
  for (const part of chunk([...new Set(files.values())], 40)) {
    const r = await get("https://commons.wikimedia.org/w/api.php", {
      action: "query", prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "600", titles: part.join("|"),
    });
    const alias = new Map<string, string>((r.query.normalized ?? []).map((n: Json) => [n.to, n.from]));
    for (const p of r.query.pages ?? []) {
      const info = p.imageinfo?.[0];
      if (!info) continue;
      const meta = info.extmetadata ?? {};
      const license = stripHtml(meta.LicenseShortName?.value) || "Voir Wikimedia Commons";
      const artist = stripHtml(meta.Artist?.value).slice(0, 150) || "Auteur inconnu";
      const url = new URL(info.thumburl ?? info.url);
      url.hostname = "upload.wikimedia.org";
      url.search = "";
      images.set(alias.get(p.title) ?? p.title, { url: url.toString(), credit: `${artist} — Wikimedia Commons`, license });
    }
  }

  // 4. Assemblage.
  const rows = ENTRIES.map((e) => {
    const w = wiki.get(e.title)!;
    const ent = entities.get(w.qid)!;
    const birthYear = year(best(ent.claims.P569));
    const deathYear = year(best(ent.claims.P570));

    const female = (ent.claims.P21 ?? []).some((c: Json) => c.mainsnak?.datavalue?.value?.id === "Q6581072");
    const byLabel = new Map<string, { start: number | null; end: number | null; title: string }>();
    for (const c of ent.claims.P39 ?? []) {
      if (c.rank === "deprecated" || !c.mainsnak?.datavalue) continue;
      const label = labels.get(c.mainsnak.datavalue.value.id);
      const title = label && positionTitle(label, female);
      if (!title) continue;
      const start = year(c.qualifiers?.P580?.[0]);
      const end = year(c.qualifiers?.P582?.[0]);
      const prev = byLabel.get(title);
      if (!prev) byLabel.set(title, { start, end, title });
      else {
        if (start !== null && (prev.start === null || start < prev.start)) prev.start = start;
        if (end !== null && (prev.end === null || end > prev.end)) prev.end = end;
      }
    }
    const career = [...byLabel.values()]
      .filter((s) => s.start !== null)
      .sort((a, b) => weight(b.title) - weight(a.title) || (a.start! - b.start!))
      .slice(0, 6)
      .sort((a, b) => a.start! - b.start!)
      .map((s) => ({
        period: s.end && s.end !== s.start ? `${s.start}–${s.end}` : `${s.start}`,
        title: s.title,
      }));

    const file = files.get(w.qid);
    const img = file ? images.get(file) : undefined;
    const description: string | undefined = ent.descriptions?.fr?.value;

    return {
      slug: slugify(w.title),
      name: w.title.replace(/\s*\(.*\)$/, ""),
      shortName: e.shortName,
      side: e.side,
      country: "country" in e ? e.country : "FRANCE",
      era: e.era,
      party: e.party ?? null,
      tagline: description ? description.charAt(0).toUpperCase() + description.slice(1) : null,
      biography: ("biography" in e && e.biography) || shortBio(w.extract).replace(/\s*\/[^/]+\/|\s*\[[^\]]+\]/g, "") || null,
      birthYear,
      deathYear,
      wikidataId: w.qid,
      wikipediaUrl: w.url,
      imageUrl: img?.url ?? null,
      imageCredit: img?.credit ?? null,
      imageLicense: img?.license ?? null,
      notoriety: Object.keys(ent.sitelinks ?? {}).filter((k) => k.endsWith("wiki") && k !== "commonswiki").length,
      career: "career" in e ? e.career : career,
    };
  });

  // 5. Rareté d'après la notoriété, et ordre des sièges dans chaque bord.
  const rarity = new Map<string, string>();
  const eraOrder = ["REVOLUTION", "TROISIEME_REPUBLIQUE", "QUATRIEME_REPUBLIQUE", "CINQUIEME_REPUBLIQUE"];
  const seat = new Map<string, number>();
  if (INTL) {
    // Cartes étrangères : rareté choisie à la main, sièges par pays puis par bord.
    INTERNATIONAL.forEach((e, k) => rarity.set(rows[k].slug, e.rarity));
    for (const key of new Set(rows.map((r) => `${r.country}/${r.side}`))) {
      rows.filter((r) => `${r.country}/${r.side}` === key)
        .sort((a, b) => eraOrder.indexOf(a.era) - eraOrder.indexOf(b.era) || (a.birthYear ?? 0) - (b.birthYear ?? 0))
        .forEach((r, idx) => seat.set(r.slug, idx));
    }
  } else {
    const left: Record<string, number> = { ...RARITY_QUOTAS };
    for (const r of rows) {
      const forced = FORCED_RARITY[r.shortName];
      if (forced) {
        rarity.set(r.slug, forced);
        left[forced]--;
      }
    }
    if (Object.values(left).some((n) => n < 0)) throw new Error("Trop de raretés imposées pour les quotas.");
    const ranked = rows.filter((r) => !rarity.has(r.slug)).sort((a, b) => b.notoriety - a.notoriety);
    let i = 0;
    for (const [r, n] of Object.entries(left)) for (let k = 0; k < n; k++) rarity.set(ranked[i++].slug, r);
    for (const side of new Set(rows.map((r) => r.side))) {
      rows.filter((r) => r.side === side)
        .sort((a, b) => eraOrder.indexOf(a.era) - eraOrder.indexOf(b.era) || (a.birthYear ?? 0) - (b.birthYear ?? 0))
        .forEach((r, idx) => seat.set(r.slug, idx));
    }
  }

  // 6. Copie locale des photos (480 px de large, WebP). Les fichiers déjà là sont gardés.
  mkdirSync(IMG_DIR, { recursive: true });
  for (const r of rows) {
    if (!r.imageUrl) continue;
    const file = join(IMG_DIR, `${r.slug}.webp`);
    if (!existsSync(file)) {
      for (let attempt = 1; ; attempt++) {
        await sleep(400);
        const res = await fetch(r.imageUrl, { headers: { "User-Agent": UA } });
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer());
          await sharp(buf).rotate().resize({ width: 480, withoutEnlargement: true }).webp({ quality: 78 }).toFile(file);
          break;
        }
        if (attempt >= 6) throw new Error(`Photo de ${r.shortName} : ${res.status}`);
        const retry = Number(res.headers.get("retry-after")) || 10 * attempt;
        console.warn(`… photo ${r.shortName} : ${res.status}, nouvel essai dans ${retry} s`);
        await sleep(retry * 1000);
      }
    }
    r.imageUrl = `/cartes/${r.slug}.webp`;
  }

  const out = rows.map((r) => ({ ...r, rarity: rarity.get(r.slug)!, seatOrder: seat.get(r.slug)! }));
  if (INTL) {
    // Garde les cartes françaises telles quelles et remplace les étrangères.
    const kept = (JSON.parse(readFileSync(OUT, "utf8")) as { slug: string; country?: string }[]).filter(
      (r) => (r.country ?? "FRANCE") === "FRANCE" && !out.some((o) => o.slug === r.slug),
    );
    writeFileSync(OUT, JSON.stringify([...kept, ...out], null, 2) + "\n");
  } else {
    // Garde les cartes étrangères déjà récupérées.
    const foreign = existsSync(OUT)
      ? (JSON.parse(readFileSync(OUT, "utf8")) as { country?: string }[]).filter((r) => (r.country ?? "FRANCE") !== "FRANCE")
      : [];
    writeFileSync(OUT, JSON.stringify([...out, ...foreign], null, 2) + "\n");
  }

  const missing = (k: keyof (typeof out)[number]) => out.filter((r) => !r[k] || (Array.isArray(r[k]) && !(r[k] as unknown[]).length)).map((r) => r.shortName);
  console.log(`✓ ${out.length} personnalités écrites dans prisma/seed/personalities.json`);
  console.log("Sans photo :", missing("imageUrl").join(", ") || "aucune");
  console.log("Sans parcours :", missing("career").join(", ") || "aucune");
  console.log("Sans biographie :", missing("biography").join(", ") || "aucune");
  console.log("Légendaires :", out.filter((r) => r.rarity === "LEGENDAIRE").map((r) => r.shortName).join(", "));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
