import { sql } from "./db";
import { PASSWORD } from "./env";
import { expect, test, uniqueName } from "./fixtures";

test.describe("visiteur", () => {
  test("la page d'accueil et les règles sont publiques", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: /Créer un compte|S’inscrire/ }).first()).toBeVisible();
    await page.goto("/regles");
    await expect(page.getByText(/Légendaire/).first()).toBeVisible();
  });

  test("les écrans de jeu exigent une connexion", async ({ page }) => {
    await page.goto("/collection");
    await expect(page).toHaveURL(/\/connexion\?next=%2Fcollection/);
  });
});

test("inscription complète : formulaire, code e-mail, pseudo, premier booster", async ({ page }) => {
  const username = uniqueName("Nouveau");
  const email = `${username.toLowerCase()}@example.test`;

  await page.goto("/inscription");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(PASSWORD);
  // Cases à cocher (le libellé des conditions contient un lien : on coche la case elle-même).
  await page.getByRole("checkbox").nth(0).check({ force: true });
  await page.getByRole("checkbox").nth(1).check({ force: true });
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL(/\/verification/);

  // Le code envoyé par e-mail (non envoyé en test) est lu en base.
  await expect.poll(async () => (await sql(`SELECT 1 FROM verification WHERE identifier LIKE $1`, [`%${email}`])).length).toBe(1);
  const [{ value }] = await sql<{ value: string }>(
    `SELECT value FROM verification WHERE identifier LIKE $1 ORDER BY "createdAt" DESC LIMIT 1`,
    [`%${email}`],
  );
  const code = value.split(":")[0];
  for (let i = 0; i < 6; i++) await page.getByLabel(`Chiffre ${i + 1}`).fill(code[i]);
  await page.getByRole("button", { name: "Valider le code" }).click();

  await expect(page).toHaveURL(/\/bienvenue\/profil/);
  await page.getByLabel("Pseudo").fill(username);
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.waitForURL(/\/(bienvenue\/regles|boosters)/);
  if (page.url().includes("/bienvenue/regles")) await page.getByRole("link", { name: /./ }).last().click();
  await expect(page).toHaveURL(/\/boosters/);

  // Les boosters de bienvenue : on en ouvre un.
  await page.getByRole("link", { name: /ouvrir un booster/i }).click();
  await expect(page).toHaveURL(/\/boosters\/ouverture/);
  await page.getByRole("button", { name: "Ouvrir sans glisser" }).click();
  await expect(page).toHaveURL(/\/boosters\/[a-z0-9]+$/, { timeout: 20_000 });
  await page.getByRole("button", { name: "Retourner la première carte" }).click();
  await page.getByRole("button", { name: "Tout révéler" }).click();
  await expect(page.getByRole("heading", { name: "Dépouillement terminé" })).toBeVisible();

  await page.goto("/collection?vue=obtenues");
  await expect(page.getByText(/sur 141 figures/)).toBeVisible();
  await expect(page.getByRole("list").first().getByRole("listitem")).toHaveCount(4); // la cinquième est un élu
});

test("une redirection après connexion ne peut pas quitter le site", async ({ page }) => {
  const username = uniqueName("Redir");
  const email = `${username.toLowerCase()}@example.test`;
  await page.request.post("/api/auth/sign-up/email", {
    data: { email, password: PASSWORD, name: username, ageConfirmed: true, acceptTerms: true },
    headers: { origin: new URL(page.url() === "about:blank" ? "http://localhost:3100" : page.url()).origin },
  });
  await sql(`UPDATE "user" SET "emailVerified" = true, username = $2, emblem = 'ballon', "onboardedAt" = now() WHERE email = $1`, [email, username]);

  await page.goto("/connexion?next=/%09/evil.example/piege");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((url) => url.pathname === "/boosters" || url.hostname !== "localhost");
  expect(new URL(page.url()).hostname).toBe("localhost");
});
