export const E2E_PORT = 3100;
export const E2E_URL = `http://localhost:${E2E_PORT}`;
export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? "postgresql://politics:politics@localhost:5433/politics_e2e?schema=public";
export const PASSWORD = "essai-local-42";
