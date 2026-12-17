import type { Country, Era, PoliticalSide, Rarity } from "../../src/generated/prisma/enums";
import type { CatalogueEntry } from "./catalogue";

/**
 * Cartes internationales : quelques figures parmi les plus connues de
 * chaque pays. Elles s'ajoutent après les 120 cartes françaises, sans
 * changer leur numéro ni leur rareté.
 *
 *   npm run seed:fetch -- --international
 *
 * Le bord politique suit l'équivalent français le plus proche ; l'époque
 * est la période française correspondant à leur rôle principal.
 * `title` est le titre exact de l'article sur fr.wikipedia.org.
 */
export type InternationalEntry = CatalogueEntry & {
  country: Exclude<Country, "FRANCE">;
  rarity: Rarity;
  /** Parcours choisi à la main : celui de Wikidata mélange titres honorifiques et mandats mineurs. */
  career: { period: string; title: string }[];
  /** Biographie corrigée, quand le résumé de Wikipédia passe mal. */
  biography?: string;
};

const R: Era = "REVOLUTION";
const III: Era = "TROISIEME_REPUBLIQUE";
const IV: Era = "QUATRIEME_REPUBLIQUE";
const V: Era = "CINQUIEME_REPUBLIQUE";

const entry = (
  country: InternationalEntry["country"],
  title: string,
  shortName: string,
  side: PoliticalSide,
  era: Era,
  rarity: Rarity,
  party: string,
  career: [string, string][],
  biography?: string,
): InternationalEntry => ({
  country, title, shortName, side, era, rarity, party, biography,
  career: career.map(([period, title]) => ({ period, title })),
});

export const INTERNATIONAL: InternationalEntry[] = [
  // ── Espagne (5) ───────────────────────────────────────────
  entry("ESPAGNE", "Francisco Franco", "Franco", "EXTREME_DROITE", III, "RARE", "Phalange",
    [["1935–1936", "Chef d’état-major de l’armée"], ["1936–1975", "Chef de l’État espagnol"]],
  ),
  entry("ESPAGNE", "Juan Carlos Ier", "Juan Carlos", "HORS_CLIVAGE", V, "RARE", "Couronne d’Espagne",
    [["1969–1975", "Prince d’Espagne"], ["1975–2014", "Roi d’Espagne"]],
  ),
  entry("ESPAGNE", "Felipe González", "González", "GAUCHE", V, "COMMUNE", "PSOE",
    [["1974–1997", "Secrétaire général du PSOE"], ["1982–1996", "Président du gouvernement d’Espagne"]],
  ),
  entry("ESPAGNE", "José María Aznar", "Aznar", "DROITE", V, "COMMUNE", "Parti populaire",
    [["1987–1989", "Président de la Junte de Castille-et-León"], ["1990–2004", "Président du Parti populaire"], ["1996–2004", "Président du gouvernement d’Espagne"]],
  ),
  entry("ESPAGNE", "Pedro Sánchez", "Sánchez", "GAUCHE", V, "COMMUNE", "PSOE",
    [["depuis 2014", "Secrétaire général du PSOE"], ["depuis 2018", "Président du gouvernement d’Espagne"]],
  ),

  // ── Italie (5) ────────────────────────────────────────────
  entry("ITALIE", "Giuseppe Garibaldi", "Garibaldi", "GAUCHE", R, "EPIQUE", "Risorgimento",
    [["1860", "Chef de l’expédition des Mille"], ["1861–1882", "Député au Parlement italien"], ["1871", "Député à l’Assemblée nationale française"]],
  ),
  entry("ITALIE", "Benito Mussolini", "Mussolini", "EXTREME_DROITE", III, "RARE", "Parti national fasciste",
    [["1922–1943", "Président du Conseil du royaume d’Italie"], ["1943–1945", "Chef de la République sociale italienne"]],
  ),
  entry("ITALIE", "Alcide De Gasperi", "De Gasperi", "CENTRE", IV, "COMMUNE", "Démocratie chrétienne",
    [["1945–1953", "Président du Conseil des ministres"], ["1954", "Président de l’Assemblée commune de la CECA"]],
  ),
  entry("ITALIE", "Silvio Berlusconi", "Berlusconi", "DROITE", V, "RARE", "Forza Italia",
    [["1994–2011", "Président du Conseil des ministres"], ["1994–2013", "Député"]],
  ),
  entry("ITALIE", "Giorgia Meloni", "Meloni", "EXTREME_DROITE", V, "COMMUNE", "Fratelli d’Italia",
    [["2008–2011", "Ministre de la Jeunesse"], ["depuis 2014", "Présidente de Fratelli d’Italia"], ["depuis 2022", "Présidente du Conseil des ministres"]],
  ),

  // ── Allemagne (5) ─────────────────────────────────────────
  entry("ALLEMAGNE", "Otto von Bismarck", "Bismarck", "DROITE", R, "LEGENDAIRE", "Conservateurs",
    [["1862–1890", "Ministre-président de Prusse"], ["1871–1890", "Chancelier de l’Empire allemand"]],
  ),
  entry("ALLEMAGNE", "Rosa Luxemburg", "Luxemburg", "EXTREME_GAUCHE", III, "RARE", "Ligue spartakiste",
    [["1914–1919", "Cofondatrice de la Ligue spartakiste"], ["1918–1919", "Cofondatrice du Parti communiste d’Allemagne"]],
  ),
  entry("ALLEMAGNE", "Konrad Adenauer", "Adenauer", "DROITE", IV, "RARE", "CDU",
    [["1917–1933", "Maire de Cologne"], ["1949–1963", "Chancelier fédéral d’Allemagne"]],
  ),
  entry("ALLEMAGNE", "Willy Brandt", "Brandt", "GAUCHE", V, "RARE", "SPD",
    [["1957–1966", "Bourgmestre-gouverneur de Berlin-Ouest"], ["1964–1987", "Président du SPD"], ["1969–1974", "Chancelier fédéral d’Allemagne"]],
  ),
  entry("ALLEMAGNE", "Angela Merkel", "Merkel", "DROITE", V, "EPIQUE", "CDU",
    [["2000–2018", "Présidente de la CDU"], ["2005–2021", "Chancelière fédérale d’Allemagne"]],
  ),

  // ── États-Unis (6) ────────────────────────────────────────
  entry("ETATS_UNIS", "George Washington", "Washington", "HORS_CLIVAGE", R, "LEGENDAIRE", "Sans étiquette",
    [["1775–1783", "Commandant en chef de l’Armée continentale"], ["1789–1797", "Président des États-Unis"]],
  ),
  entry("ETATS_UNIS", "Abraham Lincoln", "Lincoln", "HORS_CLIVAGE", R, "LEGENDAIRE", "Parti républicain",
    [["1847–1849", "Représentant des États-Unis"], ["1861–1865", "Président des États-Unis"]],
    "Abraham Lincoln, né le 12 février 1809 dans le comté de Hardin et mort assassiné le 15 avril 1865 à Washington, est un homme d'État américain. Il est le 16e président des États-Unis, en fonction du 4 mars 1861 jusqu'à sa mort, et le premier issu du Parti républicain. Il préside le pays durant la guerre de Sécession, préserve l'Union contre les États confédérés et fait adopter le 13e amendement abolissant l'esclavage.",
  ),
  entry("ETATS_UNIS", "Franklin Delano Roosevelt", "Roosevelt", "GAUCHE", III, "EPIQUE", "Parti démocrate",
    [["1929–1932", "Gouverneur de New York"], ["1933–1945", "Président des États-Unis"]],
  ),
  entry("ETATS_UNIS", "John Fitzgerald Kennedy", "Kennedy", "GAUCHE", V, "EPIQUE", "Parti démocrate",
    [["1953–1960", "Sénateur des États-Unis"], ["1961–1963", "Président des États-Unis"]],
  ),
  entry("ETATS_UNIS", "Barack Obama", "Obama", "GAUCHE", V, "EPIQUE", "Parti démocrate",
    [["2005–2008", "Sénateur des États-Unis"], ["2009–2017", "Président des États-Unis"]],
  ),
  entry("ETATS_UNIS", "Donald Trump", "Trump", "DROITE", V, "EPIQUE", "Parti républicain",
    [["2017–2021", "Président des États-Unis"], ["depuis 2025", "Président des États-Unis"]],
  ),
];
