import { sql } from "./db";
import { E2E_URL } from "./env";
import { createPlayer, expect, signIn, test, uniqueName } from "./fixtures";

const headers = { origin: E2E_URL };

test("aucun compte ne se crée sans passer par l'inscription", async ({ page }) => {
  const email = `${uniqueName("intrus").toLowerCase()}@example.test`;
  const code = await page.request.post("/api/auth/email-otp/send-verification-otp", { headers, data: { email, type: "sign-in" } });
  expect(code.status()).toBe(400);
  const login = await page.request.post("/api/auth/sign-in/email-otp", { headers, data: { email, otp: "123456" } });
  expect(login.status()).toBe(404);
  expect(await sql(`SELECT id FROM "user" WHERE email = $1`, [email])).toHaveLength(0);
});

test("un joueur connecté n'atteint ni l'administration ni les routes fermées", async ({ page }) => {
  const player = await createPlayer(page, "Curieux");
  await signIn(page, player.email);
  expect((await page.request.get("/api/auth/admin/list-users")).status()).toBe(404);
  expect((await page.request.post("/api/auth/admin/set-role", { headers, data: { userId: player.id, role: "admin" } })).status()).toBe(404);
  expect((await page.request.post("/api/auth/update-user", { headers, data: { name: "x" } })).status()).toBe(404);
  await page.goto("/admin");
  await expect(page.getByText("Cette page n’existe pas")).toBeVisible();
  const [{ role }] = await sql<{ role: string }>(`SELECT role FROM "user" WHERE id = $1`, [player.id]);
  expect(role).toBe("user");
});
