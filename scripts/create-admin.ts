/**
 * Crée un compte administrateur, ou promeut un compte existant.
 *
 *   npm run admin:create -- ton@email.fr
 *
 * Si le compte n'existe pas, un mot de passe aléatoire est généré et affiché
 * une seule fois : change-le ensuite avec « Mot de passe oublié ».
 */
import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { emailSchema } from "../src/lib/validation";

async function main() {
  const parsed = emailSchema.safeParse(process.argv[2]);
  if (!parsed.success) {
    console.error("Usage : npm run admin:create -- ton@email.fr");
    process.exit(1);
  }
  const email = parsed.data;
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

  try {
    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      await db.user.update({ where: { id: existing.id }, data: { role: "admin", banned: false, emailVerified: true } });
      console.log(`✔ ${email} est maintenant administrateur.`);
      return;
    }

    const password = randomBytes(18).toString("base64url");
    const id = randomUUID().replace(/-/g, "");
    await db.user.create({
      data: {
        id,
        email,
        name: "Admin",
        emailVerified: true,
        role: "admin",
        onboardedAt: new Date(),
        accounts: {
          create: { id: randomUUID().replace(/-/g, ""), accountId: id, providerId: "credential", password: await hashPassword(password) },
        },
      },
    });
    console.log(`✔ Compte administrateur créé : ${email}`);
    console.log(`  Mot de passe provisoire (affiché une seule fois) : ${password}`);
    console.log("  Connecte-toi sur /connexion puis va sur /admin.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
