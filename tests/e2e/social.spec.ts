import { sql } from "./db";
import { createPlayer, expect, signIn, test } from "./fixtures";

test("demande d'ami, acceptation et vitrine visible par l'ami", async ({ page }) => {
  const alice = await createPlayer(page, "Alice", { cards: 10 });
  const bob = await createPlayer(page, "Bob");

  await signIn(page, alice.email);
  await page.goto("/profil/vitrine");
  const picks = page.getByRole("button", { pressed: false }).filter({ has: page.getByRole("img") });
  await picks.nth(0).click();
  await picks.nth(1).click();
  await page.getByRole("button", { name: "Enregistrer ma vitrine" }).click();
  await expect(page).toHaveURL(/\/profil$/);

  await page.goto(`/amis?q=${bob.username.slice(0, 6)}`);
  await page.getByRole("link", { name: new RegExp(bob.username) }).click();
  await page.getByRole("button", { name: "Ajouter en ami" }).click();
  await expect(page.getByRole("button", { name: /Demande envoyée/ })).toBeVisible();

  await signIn(page, bob.email);
  await page.goto("/notifications");
  await expect(page.getByText(`${alice.username} veut être ton ami`)).toBeVisible();
  await page.goto("/amis");
  await page.getByRole("button", { name: "Accepter" }).click();
  // Le joueur passe dans « Mes amis » (le libellé « Amis ! » peut n'apparaître qu'un instant).
  await expect(page.getByText("Mes amis · 1")).toBeVisible();

  await page.goto(`/joueurs/${alice.username}`);
  await expect(page.getByRole("button", { name: /Vous êtes amis/ })).toBeVisible();
  const showcase = await sql(`SELECT 1 FROM "ShowcaseSlot" WHERE "userId" = $1`, [alice.id]);
  expect(showcase).toHaveLength(2);
  await expect(page.locator("section", { hasText: "Vitrine" }).getByRole("listitem")).toHaveCount(2);
});

test("le profil public n'affiche jamais l'adresse e-mail", async ({ page }) => {
  const alice = await createPlayer(page, "Privee");
  const viewer = await createPlayer(page, "Curieux");
  await signIn(page, viewer.email);
  await page.goto(`/joueurs/${alice.username}`);
  await expect(page.getByRole("heading", { name: alice.username })).toBeVisible();
  expect(await page.content()).not.toContain(alice.email);
});
