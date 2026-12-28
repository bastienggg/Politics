/**
 * Remplit la table des personnalités à partir de prisma/seed : personalities.json
 * (figures), deputes.json et maires.json (npm run seed:fetch-elus).
 *
 *   npm run db:seed              ajoute seulement les cartes absentes
 *   npm run db:seed -- --update  met aussi à jour les cartes existantes
 *                                (textes, dates, photo, parcours ; jamais la
 *                                rareté, qui se règle dans l'admin)
 *
 * Les cartes sont reconnues par leur slug. Sans risque à relancer.
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { personalitySchema } from "../../src/lib/admin/schemas";

type Row = {
  slug: string;
  name: string;
  shortName: string;
  side: string;
  country?: string;
  set?: string;
  era: string;
  rarity: string;
  party: string | null;
  tagline: string | null;
  biography: string | null;
  birthYear: number | null;
  deathYear: number | null;
  seatOrder: number;
  wikidataId: string | null;
  wikipediaUrl: string | null;
  imageUrl: string | null;
  imageCredit: string | null;
  imageLicense: string | null;
  career: { period: string; title: string }[];
};

async function main() {
  const update = process.argv.includes("--update");
  const rows: Row[] = ["personalities.json", "deputes.json", "maires.json"].flatMap((f) =>
    JSON.parse(readFileSync(join(__dirname, f), "utf8")),
  );
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

  let created = 0;
  let updated = 0;
  let skipped = 0;
  try {
    const known = new Map((await db.personality.findMany({ select: { id: true, slug: true } })).map((p) => [p.slug, p]));
    for (const row of rows) {
      // Mêmes règles de validation que le formulaire de l'admin.
      const input = Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v ?? undefined]));
      const parsed = personalitySchema.safeParse(input);
      if (!parsed.success) {
        console.error(`✗ ${row.slug} :`, parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join(" ; "));
        process.exitCode = 1;
        continue;
      }
      const { career, slug: _slug, ...fields } = parsed.data;
      const card = { ...fields, slug: row.slug };
      const extra = { wikidataId: row.wikidataId, seatOrder: row.seatOrder };
      const steps = career.map((s, position) => ({ ...s, position }));

      const existing = known.get(card.slug);
      if (!existing) {
        await db.personality.create({ data: { ...card, ...extra, career: { create: steps } } });
        created++;
      } else if (update) {
        const { rarity: _keep, ...fields } = card;
        await db.$transaction([
          db.careerStep.deleteMany({ where: { personalityId: existing.id } }),
          db.personality.update({ where: { id: existing.id }, data: { ...fields, ...extra, career: { create: steps } } }),
        ]);
        updated++;
      } else {
        skipped++;
      }
    }
  } finally {
    await db.$disconnect();
  }
  console.log(`✓ ${created} créées, ${updated} mises à jour, ${skipped} déjà présentes (sur ${rows.length}).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
