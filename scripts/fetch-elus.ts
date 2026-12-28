/**
 * Récupère les élus en exercice et écrit prisma/seed/deputes.json et
 * prisma/seed/maires.json :
 *   - tous les députés, d'après les données ouvertes de l'Assemblée nationale ;
 *   - les maires des communes de 50 000 habitants et plus, d'après le Répertoire
 *     national des élus et les résultats des municipales 2026 (ministère de l'Intérieur).
 * Wikidata et Wikimedia Commons complètent avec le parcours et la photo libre.
 *
 *   npm run seed:fetch-elus
 *
 * Les fichiers JSON sont versionnés : le seed ne dépend pas du réseau. À la
 * relance, un élu déjà présent garde son numéro et les nouveaux sont ajoutés à la suite.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { slugify } from "../src/lib/admin/schemas";

const SEED = join(__dirname, "..", "prisma", "seed");
const IMG_DIR = join(__dirname, "..", "public", "cartes");
const UA = "politics-seed/1.0 (seed script)";
const MIN_POPULATION = 50_000;

const AN = "https://data.assemblee-nationale.fr/static/openData/repository/17/amo/deputes_actifs_mandats_actifs_organes/AMO10_deputes_actifs_mandats_actifs_organes.json.zip";
const GOUV = "https://static.data.gouv.fr/resources";
const RNE = `${GOUV}/repertoire-national-des-elus-1/20261120-104746/elus-maire-mai.csv`;
const TOUR1 = `${GOUV}/elections-municipales-2026-resultats-du-premier-tour/20260320-164339/municipales-2026-resultats-communes-2026-03-20.csv`;
const TOUR2 = `${GOUV}/elections-municipales-2026-resultats-du-scond-tour/20260323-180124/municipales-2026-resultats-communes-2026-03-23-16h14.csv`;
const COMMUNES = "https://geo.api.gouv.fr/communes?fields=nom,code,population&format=json";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- réponses JSON des sources ouvertes
type Json = Record<string, any>;
type Side = "EXTREME_GAUCHE" | "GAUCHE" | "ECOLOGIE" | "CENTRE" | "DROITE" | "EXTREME_DROITE" | "HORS_CLIVAGE";

type Elu = {
  name: string;
  lastName: string;
  female: boolean;
  birth: string; // AAAA-MM-JJ
  side: Side;
  party: string | null;
  tagline: string;
  biography: string;
  since: number;
  anId?: string;
};

/** Groupe parlementaire → bord et nom court. Les non-inscrits sont « hors clivage ». */
const GROUPS: Record<string, [Side, string]> = {
  "Rassemblement National": ["EXTREME_DROITE", "Rassemblement national"],
  "Ensemble pour la République": ["CENTRE", "Ensemble pour la République"],
  "La France insoumise - Nouveau Front Populaire": ["GAUCHE", "La France insoumise"],
  "Socialistes et apparentés": ["GAUCHE", "Socialistes"],
  "Droite Républicaine": ["DROITE", "Droite républicaine"],
  "Écologiste et Social": ["ECOLOGIE", "Écologiste et social"],
  "Les Démocrates": ["CENTRE", "Les Démocrates"],
  "Horizons & Indépendants": ["CENTRE", "Horizons"],
  "Libertés, Indépendants, Outre-mer et Territoires": ["CENTRE", "LIOT"],
  "Union des droites pour la République": ["DROITE", "UDR"],
  "Gauche Démocrate et Républicaine": ["GAUCHE", "Gauche démocrate et rép."],
  "Non inscrit": ["HORS_CLIVAGE", "Non inscrit"],
};

/** Nuance de la liste élue (ministère de l'Intérieur) → bord et libellé. */
const NUANCES: Record<string, [Side, string]> = {
  LEXG: ["EXTREME_GAUCHE", "Extrême gauche"],
  LCOM: ["GAUCHE", "Parti communiste"],
  LFI: ["GAUCHE", "La France insoumise"],
  LSOC: ["GAUCHE", "Parti socialiste"],
  LUG: ["GAUCHE", "Union de la gauche"],
  LDVG: ["GAUCHE", "Divers gauche"],
  LVEC: ["ECOLOGIE", "Les Écologistes"],
  LECO: ["ECOLOGIE", "Écologiste"],
  LREN: ["CENTRE", "Renaissance"],
  LMDM: ["CENTRE", "MoDem"],
  LHOR: ["CENTRE", "Horizons"],
  LUDI: ["CENTRE", "UDI"],
  LUC: ["CENTRE", "Union du centre"],
  LDVC: ["CENTRE", "Divers centre"],
  LLR: ["DROITE", "Les Républicains"],
  LUD: ["DROITE", "Union de la droite"],
  LDVD: ["DROITE", "Divers droite"],
  LDSV: ["DROITE", "Droite souverainiste"],
  LUDR: ["DROITE", "UDR"],
  LRN: ["EXTREME_DROITE", "Rassemblement national"],
  LUXD: ["EXTREME_DROITE", "Union à l’extrême droite"],
  LEXD: ["EXTREME_DROITE", "Extrême droite"],
  LREC: ["EXTREME_DROITE", "Reconquête"],
  LREG: ["HORS_CLIVAGE", "Régionaliste"],
  LDIV: ["HORS_CLIVAGE", "Divers"],
};

/** « de l’Ain », « du Nord », « des Landes ». */
const DE: Record<string, string> = Object.fromEntries(
  [
    ["de l’", "Ain Aisne Allier Ardèche Ariège Aube Aude Aveyron Eure Hérault Indre Isère Oise Orne Yonne Essonne"],
    ["d’", "Eure-et-Loir Ille-et-Vilaine Indre-et-Loire"],
    ["du", "Bas-Rhin Calvados Cantal Cher Doubs Finistère Gard Gers Haut-Rhin Jura Loiret Lot Morbihan Nord Pas-de-Calais Puy-de-Dôme Rhône Tarn Val-d'Oise Val-de-Marne Var Vaucluse"],
    ["des", "Alpes-de-Haute-Provence Alpes-Maritimes Ardennes Bouches-du-Rhône Côtes-d'Armor Deux-Sèvres Hautes-Alpes Hautes-Pyrénées Hauts-de-Seine Landes Pyrénées-Atlantiques Pyrénées-Orientales Vosges Yvelines"],
    ["de", "Paris Mayotte Saône-et-Loire Loir-et-Cher Lot-et-Garonne Maine-et-Loire Tarn-et-Garonne Meurthe-et-Moselle Seine-et-Marne"],
  ].flatMap(([prep, names]) => names.split(" ").map((n) => [n, prep.endsWith("’") ? prep + n : `${prep} ${n}`])),
);
const ofDepartment = (d: string) => {
  if (DE[d]) return DE[d];
  if (d === "Territoire de Belfort") return "du Territoire de Belfort";
  if (/hors de France/i.test(d)) return "des Français de l’étranger";
  if (d === "La Réunion" || d === "Réunion") return "de La Réunion";
  if (/^(Polynésie|Nouvelle|Guadeloupe|Martinique|Guyane)/.test(d)) return `de ${/^(Guade|Mart|Guy)/.test(d) ? "" : "la "}${d}`.replace("de la Nouvelle", "de Nouvelle").replace("Française", "française");
  if (/^(Saint-|Wallis)/.test(d)) return `de ${d}`;
  return `de la ${d}`;
};
const ofCity = (c: string) =>
  c.startsWith("Le ") ? `du ${c.slice(3)}` : c.startsWith("Les ") ? `des ${c.slice(4)}` : /^[AEIOUYÉÈÎ]/.test(c) ? `d’${c}` : `de ${c}`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const chunk = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
const strip = (s = "") => s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]+/g, " ").trim();
/** « GRÉGOIRE » → « Grégoire », « DE LA TOUR » → « de la Tour ». */
const titleCase = (s: string) =>
  s.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/(?<=\s)(De|Du|Des|La|Le)(?=\s)/g, (m) => m.toLowerCase());

async function fetchRetry(url: string | URL, init?: RequestInit): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { ...init, headers: { "User-Agent": UA, "Api-User-Agent": UA, ...init?.headers } });
    if (res.ok) return res;
    if (attempt >= 10 || (res.status !== 429 && res.status < 500)) throw new Error(`${res.status} ${url}`);
    const wait = Math.max(Number(res.headers.get("retry-after")) || 0, 5 * attempt);
    console.warn(`… ${res.status} ${new URL(url).hostname}, nouvel essai dans ${wait} s`);
    await sleep(wait * 1000);
  }
}
async function wiki(host: string, params: Record<string, string>): Promise<Json> {
  await sleep(500); // reste poli avec les API Wikimedia
  const u = new URL(`https://${host}/w/api.php`);
  for (const [k, v] of Object.entries({ format: "json", formatversion: "2", ...params })) u.searchParams.set(k, v);
  return (await fetchRetry(u)).json();
}
async function sparql(query: string): Promise<Json[]> {
  const res = await fetchRetry("https://query.wikidata.org/sparql", {
    method: "POST",
    body: new URLSearchParams({ query, format: "json" }),
    headers: { Accept: "application/sparql-results+json" },
  });
  return ((await res.json()) as Json).results.bindings;
}

const yearOf = (claim?: Json): number | null => {
  const t = claim?.mainsnak?.datavalue?.value?.time ?? claim?.datavalue?.value?.time;
  const m = typeof t === "string" ? /^\+(\d+)-/.exec(t) : null;
  return m ? Number(m[1]) : null;
};

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ";") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  return rows;
}

// ── Assemblée nationale ──────────────────────────────────────

async function loadDeputies(): Promise<Elu[]> {
  const dir = mkdtempSync(join(tmpdir(), "an-"));
  writeFileSync(join(dir, "an.zip"), Buffer.from(await (await fetchRetry(AN)).arrayBuffer()));
  execFileSync("unzip", ["-q", join(dir, "an.zip"), "-d", join(dir, "x")]);
  const base = join(dir, "x", "json");
  const read = (p: string) => JSON.parse(readFileSync(join(base, p), "utf8"));
  const out: (Elu & { sort: string })[] = [];
  for (const f of readdirSync(join(base, "acteur"))) {
    const a = read(`acteur/${f}`).acteur as Json;
    const mandates = [a.mandats.mandat].flat() as Json[];
    const seat = mandates.find((m) => m.typeOrgane === "ASSEMBLEE" && !m.dateFin);
    const gp = mandates.find((m) => m.typeOrgane === "GP" && !m.dateFin);
    if (!seat) continue;
    const label: string = gp ? read(`organe/${gp.organes.organeRef}.json`).organe.libelle : "Non inscrit";
    if (!GROUPS[label]) throw new Error(`Groupe inconnu : ${label}`);
    const [side, party] = GROUPS[label];
    const { civ, prenom } = a.etatCivil.ident;
    // « Martin (Gironde) » : précision ajoutée par l'Assemblée pour les homonymes.
    const nom: string = a.etatCivil.ident.nom.replace(/ \([^)]*\)$/, "");
    const female = civ === "Mme";
    const birth: string = a.etatCivil.infoNaissance.dateNais;
    const place = a.etatCivil.infoNaissance.villeNais as unknown;
    const { departement, numDepartement, numCirco } = seat.election.lieu;
    const circo = `${numCirco}${numCirco === "1" ? "re" : "e"} circonscription`;
    const since = Number(seat.dateDebut.slice(0, 4));
    const e = female ? "e" : "";
    const where = ofDepartment(departement);
    const group = label === "Non inscrit" ? `siège parmi les non-inscrits` : `siège au groupe « ${label} »`;
    out.push({
      name: `${prenom} ${nom}`, lastName: nom, female, birth, side, party, since,
      anId: String(a.uid["#text"] ?? a.uid).replace("PA", ""),
      tagline: `Député${e} ${where}, ${circo}`,
      biography: `${prenom} ${nom}, né${e} en ${birth.slice(0, 4)}${typeof place === "string" ? ` à ${place}` : ""}, siège à l’Assemblée nationale. ` +
        `Député${e} ${where} (${circo}), ${female ? "elle" : "il"} ${group}.`,
      sort: `${numDepartement.padStart(3, "0")}/${numCirco.padStart(2, "0")}`,
    });
  }
  return out.sort((a, b) => a.sort.localeCompare(b.sort)).map(({ sort: _sort, ...d }) => d);
}

// ── Maires ───────────────────────────────────────────────────

async function loadMayors(): Promise<Elu[]> {
  const [rne, t1, t2, communes] = await Promise.all([
    ...[RNE, TOUR1, TOUR2].map(async (u) => parseCsv(await (await fetchRetry(u)).text())),
    fetchRetry(COMMUNES).then((r) => r.json()),
  ]) as [string[][], string[][], string[][], { nom: string; code: string; population?: number }[]];
  const col = rne[0].findIndex((h) => h.startsWith("Code de la commune"));
  const byCode = new Map(rne.slice(1).map((r) => [r[col], r]));
  /** Nuance de la liste arrivée en tête au dernier tour où la commune a voté. */
  const nuance = new Map<string, string>();
  for (const table of [t1, t2]) {
    const h = table[0];
    const votes = h.flatMap((x, i) => (/^Voix \d+$/.test(x) ? [i] : []));
    const nuances = h.flatMap((x, i) => (/^Nuance liste \d+$/.test(x) ? [i] : []));
    for (const r of table.slice(1)) {
      let best = 0;
      votes.forEach((_, k) => { if (Number(r[votes[k]] || 0) > Number(r[votes[best]] || 0)) best = k; });
      if (r[nuances[best]]) nuance.set(r[2], r[nuances[best]]);
    }
  }
  const out: Elu[] = [];
  for (const c of communes.filter((c) => (c.population ?? 0) >= MIN_POPULATION).sort((a, b) => b.population! - a.population!)) {
    const r = byCode.get(c.code);
    if (!r) { console.warn(`Maire absent du répertoire : ${c.nom}`); continue; }
    const [nom, prenom, sexe, birth] = r.slice(col + 2, col + 6);
    const code = nuance.get(c.code);
    if (code && !NUANCES[code]) throw new Error(`Nuance inconnue : ${code} (${c.nom})`);
    if (!code) console.warn(`Nuance absente : ${c.nom}`);
    const [side, party] = code ? NUANCES[code] : (["HORS_CLIVAGE", null] as const);
    const female = sexe === "F", e = female ? "e" : "";
    const lastName = titleCase(nom);
    const name = `${prenom} ${lastName}`;
    out.push({
      name, lastName, female, birth, side, party, since: Number(r[col + 9 - 1]?.slice(0, 4)) || 2026,
      tagline: `Maire ${ofCity(c.nom)}`,
      biography: `${name}, né${e} en ${birth.slice(0, 4)}, est maire ${ofCity(c.nom)}. ` +
        `${party ? `Élu${e} en 2026 sur une liste classée « ${party} » par le ministère de l’Intérieur, ${female ? "elle" : "il"}` : female ? "Elle" : "Il"} ` +
        `dirige une commune de ${c.population!.toLocaleString("fr-FR").replace(/\s/g, " ")} habitants.`,
    });
  }
  return out;
}

// ── Wikidata et Commons ──────────────────────────────────────

/** Relie chaque élu à sa fiche Wikidata : identifiant de l'Assemblée, sinon date de naissance et nom. */
async function matchWikidata(elus: Elu[]) {
  const qids = new Map<Elu, string>();
  for (const part of chunk(elus.filter((e) => e.anId), 200)) {
    const rows = await sparql(`SELECT ?p ?id WHERE { VALUES ?id { ${part.map((e) => `"${e.anId}"`).join(" ")} } ?p wdt:P4123 ?id }`);
    const byId = new Map(rows.map((r) => [r.id.value, r.p.value.split("/").pop()]));
    for (const e of part) if (byId.has(e.anId!)) qids.set(e, byId.get(e.anId!)!);
  }
  for (const part of chunk(elus.filter((e) => !qids.has(e)), 60)) {
    const rows = await sparql(`SELECT ?p ?b ?l WHERE { VALUES ?b { ${part.map((e) => `"${e.birth}T00:00:00Z"^^xsd:dateTime`).join(" ")} }
      ?p wdt:P569 ?b; wdt:P27 wd:Q142; wdt:P106 wd:Q82955; rdfs:label ?l. FILTER(LANG(?l) = "fr") }`);
    for (const e of part) {
      const hit = rows.filter((r) => r.b.value.startsWith(e.birth) && fold(r.l.value).endsWith(fold(e.lastName)));
      if (new Set(hit.map((r) => r.p.value)).size === 1) qids.set(e, hit[0].p.value.split("/").pop());
    }
  }
  return qids;
}

function positionTitle(label: string, female: boolean): string | null {
  const m = /^(.+?) ou (.+)$/.exec(label);
  let t = m ? (female ? m[2] : m[1]) : label;
  t = t.charAt(0).toUpperCase() + t.slice(1);
  if (female && !m) {
    t = t
      .replace(/^Président(?!e)/, "Présidente").replace(/^Vice-président(?!e)/, "Vice-présidente")
      .replace(/^Député(?!e)/, "Députée").replace(/^Sénateur /, "Sénatrice ")
      .replace(/^Conseill(er|ère) (départemental|municipal|régional|général)(?!e)/, "Conseillère $2e").replace(/^Conseiller /, "Conseillère ")
      .replace(/^Adjoint /, "Adjointe ");
  }
  // Trop vague pour apprendre quelque chose au joueur.
  if (/^((Vice-)?présidente?|Membre|Maire|Conseill(er|ère)|Secrétaire générale?|Adjointe? au maire)$/i.test(t)) return null;
  // Le mandat en cours vient des sources officielles.
  if (/^Député(e)?( français(e)?| de l'Assemblée nationale.*)?$/i.test(t) || /assemblée nationale française/i.test(t)) return null;
  return t;
}
const weight = (l: string) => (/ministre|garde des sceaux|secrétaire d'état/i.test(l) ? 7 : /président/i.test(l) ? 6 : /maire/i.test(l) ? 4 : 3);

/** Fiches des députés, à compléter quand ils sont aussi maires. */
let doubles: Json[] = [];

async function build(elus: Elu[], kind: "DEPUTES" | "MAIRES", taken: Set<string>, slugs: Set<string>, quotas: { EPIQUE: number; RARE: number }) {
  const file = join(SEED, kind === "DEPUTES" ? "deputes.json" : "maires.json");
  const previous: Json[] = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
  const qids = await matchWikidata(elus);

  const entities = new Map<string, Json>();
  for (const part of chunk([...new Set(qids.values())], 50)) {
    const r = await wiki("www.wikidata.org", { action: "wbgetentities", ids: part.join("|"), props: "claims|sitelinks" });
    for (const [id, ent] of Object.entries<Json>(r.entities)) entities.set(id, ent);
  }
  const positions = new Set<string>();
  for (const ent of entities.values()) for (const c of ent.claims?.P39 ?? []) if (c.mainsnak?.datavalue) positions.add(c.mainsnak.datavalue.value.id);
  const labels = new Map<string, string>();
  for (const part of chunk([...positions], 50)) {
    const r = await wiki("www.wikidata.org", { action: "wbgetentities", ids: part.join("|"), props: "labels", languages: "fr" });
    for (const [id, ent] of Object.entries<Json>(r.entities)) if (ent.labels?.fr) labels.set(id, ent.labels.fr.value);
  }

  const rows: Json[] = [];
  for (const e of elus) {
    const qid = qids.get(e);
    if (qid && taken.has(qid)) {
      console.log(`Déjà dans le jeu : ${e.name}`);
      // Député et maire à la fois : une seule carte, qui mentionne les deux mandats.
      const other = kind === "MAIRES" && doubles.find((d) => d.wikidataId === qid);
      if (other) {
        other.career = other.career.filter((s: Json) => s.title !== e.tagline);
        other.career.push({ period: `depuis ${e.since}`, title: e.tagline });
        other.biography += ` ${e.female ? "Elle" : "Il"} est aussi ${e.tagline.replace("Maire", "maire")}.`;
      }
      continue;
    }
    if (qid) taken.add(qid);
    const known = previous.find((p) => (qid && p.wikidataId === qid) || (p.name === e.name && p.birthYear === Number(e.birth.slice(0, 4))));
    let slug: string = known?.slug ?? slugify(e.name);
    if (!known && slugs.has(slug)) slug = `${slug}-${kind === "DEPUTES" ? "depute" : "maire"}`;
    if (slugs.has(slug)) throw new Error(`Slug en double : ${slug}`);
    slugs.add(slug);

    const ent = qid ? entities.get(qid) : undefined;
    const article = ent?.sitelinks?.frwiki?.title as string | undefined;
    // Wikipédia garde les accents des majuscules (« Éric »), pas les fichiers officiels.
    const wikiName = article?.replace(/\s*\(.*\)$/, "");
    if (wikiName && wikiName !== e.name && fold(wikiName) === fold(e.name)) {
      e.biography = e.biography.replace(e.name, wikiName);
      e.name = wikiName;
    }
    const steps = new Map<string, { start: number; end: number | null }>();
    for (const c of ent?.claims?.P39 ?? []) {
      if (c.rank === "deprecated" || !c.mainsnak?.datavalue) continue;
      const label = labels.get(c.mainsnak.datavalue.value.id);
      const title = label && positionTitle(label, e.female);
      const start = yearOf(c.qualifiers?.P580?.[0]);
      if (!title || !start) continue;
      const end = yearOf(c.qualifiers?.P582?.[0]);
      const prev = steps.get(title);
      steps.set(title, prev ? { start: Math.min(prev.start, start), end: Math.max(prev.end ?? 0, end ?? 0) || null } : { start, end });
    }
    const career = [...steps]
      .filter(([title, s]) => !(kind === "MAIRES" ? /^maire /i.test(title) : /^Députée? d/.test(title) && s.start >= e.since))
      .sort((a, b) => weight(b[0]) - weight(a[0]) || a[1].start - b[1].start)
      .slice(0, 5)
      .sort((a, b) => a[1].start - b[1].start)
      .map(([title, s]) => ({ period: s.end && s.end !== s.start ? `${s.start}–${s.end}` : `${s.start}`, title: title.slice(0, 160) }));
    career.push({ period: `depuis ${e.since}`, title: e.tagline });

    const image = (ent?.claims?.P18 ?? []).find((c: Json) => c.rank === "preferred") ?? ent?.claims?.P18?.[0];
    rows.push({
      slug, name: e.name, shortName: e.lastName.slice(0, 40), set: kind, side: e.side, country: "FRANCE", era: "CINQUIEME_REPUBLIQUE",
      party: e.party, tagline: e.tagline, biography: e.biography, birthYear: Number(e.birth.slice(0, 4)), deathYear: null,
      wikidataId: qid ?? null,
      wikipediaUrl: article ? `https://fr.wikipedia.org/wiki/${encodeURIComponent(article.replace(/ /g, "_"))}` : null,
      imageUrl: image?.mainsnak?.datavalue ? `File:${image.mainsnak.datavalue.value}` : null,
      imageCredit: null, imageLicense: null,
      notoriety: Object.keys(ent?.sitelinks ?? {}).filter((k) => k.endsWith("wiki") && k !== "commonswiki").length,
      views: known?.views ?? 0,
      career, rarity: known?.rarity ?? null, seatOrder: known?.seatOrder ?? null,
    });
  }

  // Photos : vignette, auteur et licence, puis copie locale en WebP.
  const infos = new Map<string, { url: string; credit: string; license: string }>();
  for (const part of chunk([...new Set(rows.flatMap((r) => (r.imageUrl ? [r.imageUrl] : [])))], 40)) {
    const r = await wiki("commons.wikimedia.org", { action: "query", prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "500", titles: part.join("|") });
    const alias = new Map<string, string>((r.query.normalized ?? []).map((n: Json) => [n.to, n.from]));
    for (const p of r.query.pages ?? []) {
      const info = p.imageinfo?.[0];
      if (!info) continue;
      infos.set(alias.get(p.title) ?? p.title, {
        url: info.thumburl ?? info.url,
        credit: `${strip(info.extmetadata?.Artist?.value).slice(0, 150) || "Auteur inconnu"} — Wikimedia Commons`,
        license: (strip(info.extmetadata?.LicenseShortName?.value) || "Voir Wikimedia Commons").slice(0, 60),
      });
    }
  }
  mkdirSync(IMG_DIR, { recursive: true });
  // Une photo à la fois : Wikimedia refuse les téléchargements en rafale.
  for (const r of rows) {
      const info = r.imageUrl && infos.get(r.imageUrl);
      r.imageUrl = null;
      if (!info) continue;
      const target = join(IMG_DIR, `${r.slug}.webp`);
      try {
        if (!existsSync(target)) {
          const buf = Buffer.from(await (await fetchRetry(info.url)).arrayBuffer());
          await sharp(buf).rotate().resize({ width: 400, withoutEnlargement: true }).webp({ quality: 74 }).toFile(target);
          await sleep(900);
        }
        Object.assign(r, { imageUrl: `/cartes/${r.slug}.webp`, imageCredit: info.credit, imageLicense: info.license });
      } catch (err) {
        console.warn(`Photo ignorée : ${r.name} (${(err as Error).message})`);
      }
  }

  // Rareté selon la notoriété (nombre d'éditions de Wikipédia), jamais revue ensuite.
  const left = { ...quotas };
  for (const r of rows) if (r.rarity === "EPIQUE" || r.rarity === "RARE") left[r.rarity as "RARE"]--;
  for (const r of rows.filter((r) => !r.rarity).sort((a, b) => b.notoriety - a.notoriety)) {
    r.rarity = left.EPIQUE-- > 0 ? "EPIQUE" : left.RARE-- > 0 ? "RARE" : "COMMUNE";
  }
  // Les anciens élus restent dans le fichier : leurs cartes sont déjà en jeu.
  const gone = previous.filter((p) => !rows.some((r) => r.slug === p.slug));
  let next = Math.max(-1, ...previous.map((p) => p.seatOrder)) + 1;
  for (const r of rows) r.seatOrder ??= next++;
  const all = [...rows, ...gone].sort((a, b) => a.seatOrder - b.seatOrder);
  writeFileSync(file, JSON.stringify(all, null, 1) + "\n");
  if (kind === "DEPUTES") doubles = all;
  else writeFileSync(join(SEED, "deputes.json"), JSON.stringify(doubles, null, 1) + "\n");
  console.log(`✓ ${kind} : ${rows.length} élus, ${rows.filter((r) => r.imageUrl).length} avec photo, ${rows.filter((r) => r.wikidataId).length} reliés à Wikidata, ${gone.length} anciens`);
  console.log("  Épiques :", rows.filter((r) => r.rarity === "EPIQUE").map((r) => r.shortName).join(", "));
}

async function main() {
  const figures: Json[] = JSON.parse(readFileSync(join(SEED, "personalities.json"), "utf8"));
  const taken = new Set<string>(figures.map((f) => f.wikidataId));
  const slugs = new Set<string>(figures.map((f) => f.slug));
  const [deputies, mayors] = await Promise.all([loadDeputies(), loadMayors()]);
  console.log(`${deputies.length} députés, ${mayors.length} maires`);
  await build(deputies, "DEPUTES", taken, slugs, { EPIQUE: 30, RARE: 130 });
  await build(mayors, "MAIRES", taken, slugs, { EPIQUE: 15, RARE: 40 });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
