import { execSync } from "node:child_process";
import { TEST_DATABASE_URL } from "./db-url";

/** Applique les migrations sur la base de test avant les tests d'intégration. */
export default function setup() {
  if (!TEST_DATABASE_URL.includes("_test")) throw new Error("La base de test doit contenir « _test » dans son nom.");
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL }, stdio: "pipe" });
}
