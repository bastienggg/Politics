import { TEST_DATABASE_URL } from "./db-url";

// Avant tout import de src/lib/db : le client Prisma lit DATABASE_URL à sa création.
process.env.DATABASE_URL = TEST_DATABASE_URL;
// Pas de notifications push pendant les tests.
delete process.env.VAPID_PUBLIC_KEY;
delete process.env.VAPID_PRIVATE_KEY;
