import { randomUUID } from "node:crypto";
import { expect, type Page, test as base } from "@playwright/test";
import { sql } from "./db";
import { E2E_URL, PASSWORD } from "./env";

let n = 0;
/** Pseudo unique par passage (lettres, chiffres, _). */
export const uniqueName = (prefix: string) => `${prefix}_${Date.now().toString(36)}${n++}`.slice(0, 20);

/** Joueur prêt à jouer, créé par l'API d'inscription puis vérifié en base. */
export async function createPlayer(page: Page, prefix: string, opts: { tokens?: number; cards?: number } = {}) {
  const username = uniqueName(prefix);
  const email = `${username.toLowerCase()}@example.test`;
  const res = await page.request.post(`${E2E_URL}/api/auth/sign-up/email`, {
    data: { email, password: PASSWORD, name: username, ageConfirmed: true, acceptTerms: true },
    headers: { origin: E2E_URL },
  });
  expect(res.ok(), await res.text()).toBeTruthy();
  const [user] = await sql<{ id: string }>(
    `UPDATE "user" SET "emailVerified" = true, username = $2, emblem = 'ballon', "onboardedAt" = now(), tokens = $3
     WHERE email = $1 RETURNING id`,
    [email, username, opts.tokens ?? 0],
  );
  if (opts.cards) {
    await sql(
      `INSERT INTO "UserCard"(id, "userId", "personalityId", quantity, "updatedAt")
       SELECT $2 || p.id, $1, p.id, 2, now() FROM "Personality" p WHERE p.set = 'FIGURES' ORDER BY p."seatOrder" LIMIT $3`,
      [user.id, randomUUID().slice(0, 8), opts.cards],
    );
  }
  return { id: user.id, username, email };
}

export async function signIn(page: Page, email: string) {
  await page.context().clearCookies();
  await page.goto("/connexion");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL(/\/boosters/);
}

export const test = base;
export { expect };
