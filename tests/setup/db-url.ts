/** Base de test locale (conteneur de dev), jamais la base de dev ni la prod. */
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://politics:politics@localhost:5433/politics_test?schema=public";
