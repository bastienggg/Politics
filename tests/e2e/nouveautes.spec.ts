import { sql } from "./db";
import { createPlayer, expect, signIn, test } from "./fixtures";

test("choisir un booster par pays et le déchirer en glissant", async ({ page }) => {
  const player = await createPlayer(page, "Tear");
  await sql(`INSERT INTO "Booster"(id, "userId") VALUES ($1, $2)`, [`b${Date.now()}`, player.id]);
  await signIn(page, player.email);
  await page.getByRole("button", { name: "Espagne" }).click();
  await expect(page.getByText("Au moins 1 carte espagnole")).toBeVisible();
  await page.getByRole("link", { name: "Dépouiller un booster" }).click();
  await expect(page.getByText("Booster Espagne")).toBeVisible();

  const box = (await page.getByTestId("booster").boundingBox())!;
  const y = box.y + 70;
  const x = box.x + box.width / 2 - 110;
  // Un petit geste ne suffit pas : le booster reste fermé.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByText("Continue, ça vient !")).toBeVisible();
  await expect(page).toHaveURL(/ouverture/);
  // Le geste reprend là où il s'était arrêté.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 220, y, { steps: 12 });
  await page.mouse.up();
  await expect(page).toHaveURL(/\/boosters\/[a-z0-9]+$/, { timeout: 20_000 });
  const [{ kind }] = await sql<{ kind: string }>(`SELECT kind::text FROM "Booster" WHERE "userId" = $1 AND "openedAt" IS NOT NULL`, [player.id]);
  expect(kind).toBe("ESPAGNE");
});

test("les nouveautés ne s'affichent qu'une fois, même sur un autre appareil", async ({ page, browser }) => {
  const player = await createPlayer(page, "News");
  await sql(`UPDATE "user" SET "createdAt" = '2026-01-01' WHERE id = $1`, [player.id]);
  await signIn(page, player.email);
  const modal = page.getByRole("dialog", { name: /Du nouveau/ });
  await expect(modal).toBeVisible();
  await modal.getByRole("button", { name: "C’est parti" }).click();
  await expect(modal).toBeHidden();
  await expect.poll(async () => (await sql<{ s: string | null }>(`SELECT "seenNews" s FROM "user" WHERE id = $1`, [player.id]))[0].s).not.toBeNull();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Boosters" })).toBeVisible();
  await expect(modal).toBeHidden();

  const other = await browser.newContext();
  const second = await other.newPage();
  await signIn(second, player.email);
  await expect(second.getByRole("heading", { name: "Boosters" })).toBeVisible();
  await expect(second.getByRole("dialog")).toHaveCount(0);
  await other.close();
});

test("ajouter une carte à la wishlist par son nom", async ({ page }) => {
  const player = await createPlayer(page, "Wish");
  await signIn(page, player.email);
  await page.goto("/collection/wishlist");
  await page.getByRole("searchbox").fill("simone veil");
  await page.getByRole("button", { name: "Ajouter à ma wishlist : Simone Veil" }).click();
  await expect.poll(async () => (await sql(`SELECT 1 FROM "WishlistItem" WHERE "userId" = $1`, [player.id])).length).toBe(1);
  await page.goto("/collection/wishlist");
  await expect(page.getByRole("list", { name: "Cartes recherchées" }).getByText("Simone Veil").first()).toBeVisible();
});
