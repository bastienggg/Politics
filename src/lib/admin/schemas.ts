import { z } from "zod";
import { CardSet, Country, Era, PoliticalSide, Rarity } from "@/generated/prisma/enums";
import { httpsUrlSchema, multiLine, singleLine } from "@/lib/validation";

const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), schema.optional());

const year = z.coerce
  .number({ error: "Année invalide." })
  .int("Année invalide.")
  .min(1700, "Année trop ancienne.")
  .max(2100, "Année invalide.");

export const careerStepSchema = z.object({
  period: singleLine(1, 30),
  title: singleLine(1, 160),
});

/** Photo copiée dans public/cartes par le script de seed. */
const localImagePath = z.string().trim().regex(/^\/cartes\/[a-z0-9-]+\.(webp|jpg|png)$/);

export const personalitySchema = z
  .object({
    name: singleLine(2, 80),
    shortName: singleLine(1, 40),
    slug: optional(
      z
        .string()
        .trim()
        .max(80)
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Minuscules, chiffres et tirets uniquement."),
    ),
    side: z.enum(PoliticalSide, { error: "Bord politique invalide." }),
    country: z.enum(Country, { error: "Pays invalide." }).default("FRANCE"),
    set: z.enum(CardSet, { error: "Série invalide." }).optional(),
    rarity: z.enum(Rarity, { error: "Rareté invalide." }),
    era: z.enum(Era, { error: "Époque invalide." }),
    party: optional(singleLine(1, 60)),
    tagline: optional(singleLine(1, 160)),
    biography: optional(multiLine(4000)),
    birthYear: optional(year),
    deathYear: optional(year),
    seatOrder: z.coerce.number().int().min(0).max(999).default(0),
    wikidataId: optional(z.string().trim().regex(/^Q\d{1,12}$/, "Identifiant Wikidata du type Q1234.")),
    wikipediaUrl: optional(httpsUrlSchema),
    imageUrl: optional(z.union([httpsUrlSchema, localImagePath], { error: "Adresse https:// ou chemin /cartes/nom.webp attendu." })),
    imageCredit: optional(singleLine(1, 200)),
    imageLicense: optional(singleLine(1, 60)),
    career: z.array(careerStepSchema).max(20, "20 étapes maximum.").default([]),
  })
  .refine((d) => !d.birthYear || !d.deathYear || d.deathYear >= d.birthYear, {
    path: ["deathYear"],
    message: "L’année de décès précède la naissance.",
  });

export type PersonalityInput = z.infer<typeof personalitySchema>;

export const idSchema = z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/, "Identifiant invalide.");

export const tokenAdjustSchema = z.object({
  userId: idSchema,
  amount: z.coerce
    .number({ error: "Montant invalide." })
    .int("Nombre entier attendu.")
    .min(-1_000_000)
    .max(1_000_000)
    .refine((n) => n !== 0, "Le montant ne peut pas être nul."),
  reason: singleLine(3, 120),
});

export const banSchema = z.object({
  userId: idSchema,
  reason: singleLine(3, 200),
  days: z.preprocess(
    (v) => (v === "" || v == null ? undefined : v),
    z.coerce.number().int().min(1).max(3650).optional(),
  ),
});

export const roleSchema = z.object({
  userId: idSchema,
  role: z.enum(["user", "admin"]),
});

/** Paramètres de recherche des listes admin (jamais utilisés tels quels). */
export const cardFiltersSchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  side: z.enum(PoliticalSide).optional().catch(undefined),
  rarity: z.enum(Rarity).optional().catch(undefined),
  era: z.enum(Era).optional().catch(undefined),
});

export const userFiltersSchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});

/** Convertit un FormData de fiche personnalité en objet à valider. */
export function personalityFromFormData(form: FormData) {
  const raw: Record<string, unknown> = {};
  const career: { period: string; title: string }[] = [];
  for (const [key, value] of form.entries()) {
    if (typeof value !== "string") continue;
    const m = key.match(/^career\.(\d{1,2})\.(period|title)$/);
    if (m) {
      const i = Number(m[1]);
      career[i] ??= { period: "", title: "" };
      career[i][m[2] as "period" | "title"] = value;
    } else {
      raw[key] = value;
    }
  }
  raw.career = career.filter((s) => s && (s.period.trim() || s.title.trim()));
  return raw;
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
