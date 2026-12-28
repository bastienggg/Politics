import { execSync } from "node:child_process";
import { E2E_DATABASE_URL } from "./env";

/** Base E2E : migrations, vrai catalogue, et aucun compte restant d'un passage précédent. */
export default async function globalSetup() {
  if (!E2E_DATABASE_URL.includes("_e2e")) throw new Error("La base E2E doit contenir « _e2e » dans son nom.");
  const env = { ...process.env, DATABASE_URL: E2E_DATABASE_URL };
  execSync("npx prisma migrate deploy", { env, stdio: "pipe" });
  execSync("npx tsx prisma/seed/seed.ts", { env, stdio: "pipe" });
  const { sql, close } = await import("./db");
  await sql(`TRUNCATE "WishlistItem", "ShowcaseSlot", "Friendship", "PushSubscription", "Notification", "TokenTransaction",
    "Listing", "BoosterCard", "Booster", "UserCard", "session", "account", "verification", "user" CASCADE`);
  await close();
}
