import type { Era, PoliticalSide } from "../../src/generated/prisma/enums";

/**
 * Les 120 personnalités du jeu.
 *
 * Seuls le bord, l'époque et le nom court sont choisis ici. Tout le reste
 * (dates, biographie, parcours, photo, parti) vient de Wikidata et Wikipédia,
 * et la rareté est calculée d'après la notoriété (nombre d'éditions de
 * Wikipédia qui consacrent un article à la personnalité).
 *
 * Répartition par bord, reprise de la maquette de l'hémicycle :
 * extrême gauche 6 · gauche 34 · écologie 8 · centre 20 · droite 32 ·
 * extrême droite 8 · hors clivage 12.
 *
 * `title` est le titre exact de l'article sur fr.wikipedia.org.
 */
export type CatalogueEntry = {
  title: string;
  shortName: string;
  side: PoliticalSide;
  era: Era;
  /** Parti affiché, si celui de Wikidata ne convient pas. */
  party?: string;
};

const R = "REVOLUTION" as const;
const III = "TROISIEME_REPUBLIQUE" as const;
const IV = "QUATRIEME_REPUBLIQUE" as const;
const V = "CINQUIEME_REPUBLIQUE" as const;

export const CATALOGUE: CatalogueEntry[] = [
  // ── Extrême gauche (6) ────────────────────────────────────
  { title: "Jean-Paul Marat", shortName: "Marat", side: "EXTREME_GAUCHE", era: R, party: "Montagnards" },
  { title: "Jacques-René Hébert", shortName: "Hébert", side: "EXTREME_GAUCHE", era: R, party: "Hébertistes" },
  { title: "Gracchus Babeuf", shortName: "Babeuf", side: "EXTREME_GAUCHE", era: R, party: "Conjuration des Égaux" },
  { title: "Louise Michel", shortName: "Michel", side: "EXTREME_GAUCHE", era: III, party: "Commune de Paris" },
  { title: "Arlette Laguiller", shortName: "Laguiller", side: "EXTREME_GAUCHE", era: V, party: "Lutte ouvrière" },
  { title: "Olivier Besancenot", shortName: "Besancenot", side: "EXTREME_GAUCHE", era: V, party: "NPA" },

  // ── Gauche (34) ───────────────────────────────────────────
  { title: "Maximilien de Robespierre", shortName: "Robespierre", side: "GAUCHE", era: R, party: "Montagnards" },
  { title: "Georges Jacques Danton", shortName: "Danton", side: "GAUCHE", era: R, party: "Montagnards" },
  { title: "Louis Antoine de Saint-Just", shortName: "Saint-Just", side: "GAUCHE", era: R, party: "Montagnards" },
  { title: "Camille Desmoulins", shortName: "Desmoulins", side: "GAUCHE", era: R, party: "Cordeliers" },
  { title: "Louis Blanc", shortName: "Blanc", side: "GAUCHE", era: III },
  { title: "Victor Hugo", shortName: "Hugo", side: "GAUCHE", era: III, party: "Gauche républicaine" },
  { title: "Léon Gambetta", shortName: "Gambetta", side: "GAUCHE", era: III, party: "Union républicaine" },
  { title: "Jules Ferry", shortName: "Ferry", side: "GAUCHE", era: III, party: "Républicains modérés" },
  { title: "Georges Clemenceau", shortName: "Clemenceau", side: "GAUCHE", era: III, party: "Parti radical" },
  { title: "Jules Guesde", shortName: "Guesde", side: "GAUCHE", era: III, party: "SFIO" },
  { title: "Jean Jaurès", shortName: "Jaurès", side: "GAUCHE", era: III, party: "SFIO" },
  { title: "Aristide Briand", shortName: "Briand", side: "GAUCHE", era: III },
  { title: "Édouard Herriot", shortName: "Herriot", side: "GAUCHE", era: III, party: "Parti radical" },
  { title: "Léon Blum", shortName: "Blum", side: "GAUCHE", era: III, party: "SFIO" },
  { title: "Jean Zay", shortName: "Zay", side: "GAUCHE", era: III, party: "Parti radical" },
  { title: "Vincent Auriol", shortName: "Auriol", side: "GAUCHE", era: IV, party: "SFIO" },
  { title: "Maurice Thorez", shortName: "Thorez", side: "GAUCHE", era: IV, party: "PCF" },
  { title: "Guy Mollet", shortName: "Mollet", side: "GAUCHE", era: IV, party: "SFIO" },
  { title: "Pierre Mendès France", shortName: "Mendès France", side: "GAUCHE", era: IV, party: "Parti radical" },
  { title: "François Mitterrand", shortName: "Mitterrand", side: "GAUCHE", era: V, party: "PS" },
  { title: "Georges Marchais", shortName: "Marchais", side: "GAUCHE", era: V, party: "PCF" },
  { title: "Michel Rocard", shortName: "Rocard", side: "GAUCHE", era: V, party: "PS" },
  { title: "Pierre Mauroy", shortName: "Mauroy", side: "GAUCHE", era: V, party: "PS" },
  { title: "Jacques Delors", shortName: "Delors", side: "GAUCHE", era: V, party: "PS" },
  { title: "Robert Badinter", shortName: "Badinter", side: "GAUCHE", era: V, party: "PS" },
  { title: "Laurent Fabius", shortName: "Fabius", side: "GAUCHE", era: V, party: "PS" },
  { title: "Édith Cresson", shortName: "Cresson", side: "GAUCHE", era: V, party: "PS" },
  { title: "Jack Lang", shortName: "Lang", side: "GAUCHE", era: V, party: "PS" },
  { title: "Lionel Jospin", shortName: "Jospin", side: "GAUCHE", era: V, party: "PS" },
  { title: "Martine Aubry", shortName: "Aubry", side: "GAUCHE", era: V, party: "PS" },
  { title: "Ségolène Royal", shortName: "Royal", side: "GAUCHE", era: V, party: "PS" },
  { title: "Christiane Taubira", shortName: "Taubira", side: "GAUCHE", era: V, party: "Walwari" },
  { title: "François Hollande", shortName: "Hollande", side: "GAUCHE", era: V, party: "PS" },
  { title: "Jean-Luc Mélenchon", shortName: "Mélenchon", side: "GAUCHE", era: V, party: "La France insoumise" },

  // ── Écologie (8) ──────────────────────────────────────────
  { title: "René Dumont", shortName: "Dumont", side: "ECOLOGIE", era: V },
  { title: "Brice Lalonde", shortName: "Lalonde", side: "ECOLOGIE", era: V, party: "Génération écologie" },
  { title: "Antoine Waechter", shortName: "Waechter", side: "ECOLOGIE", era: V, party: "Les Verts" },
  { title: "Dominique Voynet", shortName: "Voynet", side: "ECOLOGIE", era: V, party: "Les Verts" },
  { title: "Noël Mamère", shortName: "Mamère", side: "ECOLOGIE", era: V, party: "Les Verts" },
  { title: "Daniel Cohn-Bendit", shortName: "Cohn-Bendit", side: "ECOLOGIE", era: V, party: "Europe Écologie" },
  { title: "Cécile Duflot", shortName: "Duflot", side: "ECOLOGIE", era: V, party: "EELV" },
  { title: "Yannick Jadot", shortName: "Jadot", side: "ECOLOGIE", era: V, party: "EELV" },

  // ── Centre (20) ───────────────────────────────────────────
  { title: "Honoré-Gabriel Riqueti de Mirabeau", shortName: "Mirabeau", side: "CENTRE", era: R },
  { title: "Gilbert du Motier de La Fayette", shortName: "La Fayette", side: "CENTRE", era: R, party: "Feuillants" },
  { title: "Nicolas de Condorcet", shortName: "Condorcet", side: "CENTRE", era: R, party: "Girondins" },
  { title: "Jacques Pierre Brissot", shortName: "Brissot", side: "CENTRE", era: R, party: "Girondins" },
  { title: "Emmanuel-Joseph Sieyès", shortName: "Sieyès", side: "CENTRE", era: R },
  { title: "Édouard Daladier", shortName: "Daladier", side: "CENTRE", era: III, party: "Parti radical" },
  { title: "Robert Schuman", shortName: "Schuman", side: "CENTRE", era: IV, party: "MRP" },
  { title: "Georges Bidault", shortName: "Bidault", side: "CENTRE", era: IV, party: "MRP" },
  { title: "Pierre Pflimlin", shortName: "Pflimlin", side: "CENTRE", era: IV, party: "MRP" },
  { title: "Alain Poher", shortName: "Poher", side: "CENTRE", era: V },
  { title: "Jean Lecanuet", shortName: "Lecanuet", side: "CENTRE", era: V, party: "UDF" },
  { title: "Jean-Jacques Servan-Schreiber", shortName: "Servan-Schreiber", side: "CENTRE", era: V, party: "Parti radical" },
  { title: "Valéry Giscard d'Estaing", shortName: "Giscard d'Estaing", side: "CENTRE", era: V, party: "UDF" },
  { title: "Simone Veil", shortName: "Veil", side: "CENTRE", era: V, party: "UDF" },
  { title: "Raymond Barre", shortName: "Barre", side: "CENTRE", era: V, party: "UDF" },
  { title: "François Bayrou", shortName: "Bayrou", side: "CENTRE", era: V, party: "MoDem" },
  { title: "Jean-Louis Borloo", shortName: "Borloo", side: "CENTRE", era: V, party: "UDI" },
  { title: "Emmanuel Macron", shortName: "Macron", side: "CENTRE", era: V, party: "Renaissance" },
  { title: "Édouard Philippe", shortName: "Philippe", side: "CENTRE", era: V, party: "Horizons" },
  { title: "Gabriel Attal", shortName: "Attal", side: "CENTRE", era: V, party: "Renaissance" },

  // ── Droite (32) ───────────────────────────────────────────
  { title: "Antoine Barnave", shortName: "Barnave", side: "DROITE", era: R, party: "Feuillants" },
  { title: "Adolphe Thiers", shortName: "Thiers", side: "DROITE", era: III },
  { title: "Patrice de Mac Mahon", shortName: "Mac Mahon", side: "DROITE", era: III, party: "Monarchistes" },
  { title: "Alexandre Millerand", shortName: "Millerand", side: "DROITE", era: III },
  { title: "Raymond Poincaré", shortName: "Poincaré", side: "DROITE", era: III, party: "Alliance démocratique" },
  { title: "Paul Reynaud", shortName: "Reynaud", side: "DROITE", era: III, party: "Alliance démocratique" },
  { title: "Georges Mandel", shortName: "Mandel", side: "DROITE", era: III },
  { title: "Antoine Pinay", shortName: "Pinay", side: "DROITE", era: IV, party: "CNIP" },
  { title: "Joseph Laniel", shortName: "Laniel", side: "DROITE", era: IV, party: "CNIP" },
  { title: "René Coty", shortName: "Coty", side: "DROITE", era: IV, party: "CNIP" },
  { title: "Charles de Gaulle", shortName: "de Gaulle", side: "DROITE", era: V, party: "UNR" },
  { title: "Michel Debré", shortName: "Debré", side: "DROITE", era: V, party: "UNR" },
  { title: "André Malraux", shortName: "Malraux", side: "DROITE", era: V, party: "UNR" },
  { title: "Georges Pompidou", shortName: "Pompidou", side: "DROITE", era: V, party: "UDR" },
  { title: "Maurice Couve de Murville", shortName: "Couve de Murville", side: "DROITE", era: V, party: "UDR" },
  { title: "Jacques Chaban-Delmas", shortName: "Chaban-Delmas", side: "DROITE", era: V, party: "UDR" },
  { title: "Pierre Messmer", shortName: "Messmer", side: "DROITE", era: V, party: "UDR" },
  { title: "Jacques Chirac", shortName: "Chirac", side: "DROITE", era: V, party: "RPR" },
  { title: "Charles Pasqua", shortName: "Pasqua", side: "DROITE", era: V, party: "RPR" },
  { title: "Édouard Balladur", shortName: "Balladur", side: "DROITE", era: V, party: "RPR" },
  { title: "Philippe Séguin", shortName: "Séguin", side: "DROITE", era: V, party: "RPR" },
  { title: "Alain Juppé", shortName: "Juppé", side: "DROITE", era: V, party: "UMP" },
  { title: "Michèle Alliot-Marie", shortName: "Alliot-Marie", side: "DROITE", era: V, party: "UMP" },
  { title: "Jean-Pierre Raffarin", shortName: "Raffarin", side: "DROITE", era: V, party: "UMP" },
  { title: "Dominique de Villepin", shortName: "de Villepin", side: "DROITE", era: V, party: "UMP" },
  { title: "Nicolas Sarkozy", shortName: "Sarkozy", side: "DROITE", era: V, party: "UMP" },
  { title: "François Fillon", shortName: "Fillon", side: "DROITE", era: V, party: "Les Républicains" },
  { title: "Michel Barnier", shortName: "Barnier", side: "DROITE", era: V, party: "Les Républicains" },
  { title: "Rachida Dati", shortName: "Dati", side: "DROITE", era: V, party: "Les Républicains" },
  { title: "Xavier Bertrand", shortName: "Bertrand", side: "DROITE", era: V, party: "Les Républicains" },
  { title: "Valérie Pécresse", shortName: "Pécresse", side: "DROITE", era: V, party: "Les Républicains" },
  { title: "Laurent Wauquiez", shortName: "Wauquiez", side: "DROITE", era: V, party: "Les Républicains" },

  // ── Extrême droite (8) ────────────────────────────────────
  { title: "Paul Déroulède", shortName: "Déroulède", side: "EXTREME_DROITE", era: III, party: "Ligue des patriotes" },
  { title: "Charles Maurras", shortName: "Maurras", side: "EXTREME_DROITE", era: III, party: "Action française" },
  { title: "Pierre Poujade", shortName: "Poujade", side: "EXTREME_DROITE", era: IV, party: "UDCA" },
  { title: "Jean-Marie Le Pen", shortName: "Le Pen", side: "EXTREME_DROITE", era: V, party: "Front national" },
  { title: "Marine Le Pen", shortName: "M. Le Pen", side: "EXTREME_DROITE", era: V, party: "Rassemblement national" },
  { title: "Marion Maréchal", shortName: "Maréchal", side: "EXTREME_DROITE", era: V },
  { title: "Éric Zemmour", shortName: "Zemmour", side: "EXTREME_DROITE", era: V, party: "Reconquête" },
  { title: "Jordan Bardella", shortName: "Bardella", side: "EXTREME_DROITE", era: V, party: "Rassemblement national" },

  // ── Hors clivage (12) ─────────────────────────────────────
  { title: "Olympe de Gouges", shortName: "de Gouges", side: "HORS_CLIVAGE", era: R },
  { title: "Henri Grégoire", shortName: "Grégoire", side: "HORS_CLIVAGE", era: R },
  { title: "Hubertine Auclert", shortName: "Auclert", side: "HORS_CLIVAGE", era: III },
  { title: "Louise Weiss", shortName: "Weiss", side: "HORS_CLIVAGE", era: III },
  { title: "Jean Moulin", shortName: "Moulin", side: "HORS_CLIVAGE", era: III, party: "Résistance" },
  { title: "Pierre Brossolette", shortName: "Brossolette", side: "HORS_CLIVAGE", era: III, party: "Résistance" },
  { title: "Jean Monnet", shortName: "Monnet", side: "HORS_CLIVAGE", era: IV },
  { title: "Gisèle Halimi", shortName: "Halimi", side: "HORS_CLIVAGE", era: V },
  { title: "Coluche", shortName: "Coluche", side: "HORS_CLIVAGE", era: V },
  { title: "Bernard Tapie", shortName: "Tapie", side: "HORS_CLIVAGE", era: V },
  { title: "Nicolas Hulot", shortName: "Hulot", side: "HORS_CLIVAGE", era: V },
  { title: "Jean Lassalle", shortName: "Lassalle", side: "HORS_CLIVAGE", era: V, party: "Résistons !" },
];

/** Nombre de cartes par rareté, attribué par ordre de notoriété décroissante. */
export const RARITY_QUOTAS = { LEGENDAIRE: 8, EPIQUE: 16, RARE: 36, COMMUNE: 60 } as const;

/**
 * Raretés choisies à la main (clé : nom court). Les autres cartes se
 * répartissent dans les quotas restants par ordre de notoriété.
 */
export const FORCED_RARITY: Record<string, "LEGENDAIRE" | "EPIQUE"> = {
  "de Gaulle": "LEGENDAIRE",
  Robespierre: "LEGENDAIRE",
  Hugo: "LEGENDAIRE",
  Jaurès: "LEGENDAIRE",
  Clemenceau: "LEGENDAIRE",
  Mitterrand: "LEGENDAIRE",
  Veil: "LEGENDAIRE",
  Macron: "LEGENDAIRE",
  Danton: "EPIQUE",
  "de Gouges": "EPIQUE",
  Michel: "EPIQUE",
  Gambetta: "EPIQUE",
  Ferry: "EPIQUE",
  Blum: "EPIQUE",
  Moulin: "EPIQUE",
  "Mendès France": "EPIQUE",
  Pompidou: "EPIQUE",
  "Giscard d'Estaing": "EPIQUE",
  Chirac: "EPIQUE",
  Badinter: "EPIQUE",
  Sarkozy: "EPIQUE",
  Hollande: "EPIQUE",
  "Le Pen": "EPIQUE",
  Mélenchon: "EPIQUE",
};
