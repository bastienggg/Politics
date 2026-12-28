import { sql } from "./db";
import { createPlayer, expect, signIn, test } from "./fixtures";

test("vendre d'un coup plusieurs centaines de doublons", async ({ page }) => {
  const player = await createPlayer(page, "Gros");
  await sql(
    `INSERT INTO "UserCard"(id, "userId", "personalityId", quantity, "updatedAt") SELECT 'g' || p.id, $1, p.id, 3, now() FROM "Personality" p`,
    [player.id],
  );
  const [{ n }] = await sql<{ n: number }>(`SELECT count(*)::int n FROM "Personality"`);
  await signIn(page, player.email);
  await page.goto("/collection/doublons");
  await page.getByRole("button", { name: `Vendre ${n * 2} cartes` }).click();
  await expect(page.getByText(`${n * 2} cartes vendues`)).toBeVisible();
  const [{ max }] = await sql<{ max: number }>(`SELECT max(quantity) FROM "UserCard" WHERE "userId" = $1`, [player.id]);
  expect(max).toBe(1);
});

test("une longue série se charge en défilant", async ({ page }) => {
  const player = await createPlayer(page, "Long", { cards: 3 });
  await signIn(page, player.email);
  await page.goto("/collection?serie=deputes");
  const items = page.getByRole("list").first().getByRole("listitem");
  await expect(items.first()).toBeVisible();
  expect(await items.count()).toBeLessThan(200);
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    expect(await items.count()).toBeGreaterThan(500);
  }).toPass({ timeout: 20_000 });
});

test("une recherche effacée ne revient pas", async ({ page }) => {
  const player = await createPlayer(page, "Cherche");
  await signIn(page, player.email);
  await page.goto("/marche");
  await page.getByRole("searchbox").fill("zzzz");
  await expect(page).toHaveURL(/q=zzzz/);
  await page.getByRole("link", { name: "Voir toutes les annonces" }).click();
  await expect(page).toHaveURL(/\/marche$/);
  await expect(page.getByRole("searchbox")).toHaveValue("");
  // Le champ attend 350 ms avant de chercher : l'ancienne recherche revenait à ce moment-là.
  await page.waitForTimeout(800);
  await expect(page).toHaveURL(/\/marche$/);
});

test("sans réseau, l'ouverture d'un booster le dit et permet de réessayer", async ({ page, context }) => {
  const player = await createPlayer(page, "Tunnel");
  await sql(`INSERT INTO "Booster"(id, "userId") VALUES ($1, $2)`, [`t${Date.now()}`, player.id]);
  await signIn(page, player.email);
  await page.goto("/boosters/ouverture");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Ouvrir sans glisser" }).click();
  await expect(page.getByText("Connexion perdue")).toBeVisible();
  await context.setOffline(false);
  await page.getByRole("button", { name: "Ouvrir sans glisser" }).click();
  await expect(page).toHaveURL(/\/boosters\/[a-z0-9]+$/, { timeout: 20_000 });
});
