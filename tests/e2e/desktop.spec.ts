import { createPlayer, expect, signIn, test } from "./fixtures";

test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

test("sur ordinateur : navigation latérale, grille large et fenêtre de filtres", async ({ page }) => {
  const player = await createPlayer(page, "Bureau", { cards: 30 });
  await signIn(page, player.email);
  await page.goto("/collection?vue=obtenues");

  // Une seule navigation visible : la latérale.
  const navs = page.getByRole("navigation", { name: "Navigation principale" });
  await expect(navs.filter({ visible: true })).toHaveCount(1);
  await expect(navs.filter({ visible: true }).getByRole("link", { name: "Amis" })).toBeVisible();

  // La grille occupe plus de 3 colonnes.
  const grid = page.getByRole("list").filter({ has: page.getByRole("link", { name: /./ }) }).last();
  const columns = await grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  expect(columns).toBeGreaterThan(3);

  // La fenêtre de filtres passe au-dessus des cartes et se ferme avec Échap.
  await page.getByRole("button", { name: "Filtres" }).click();
  const dialog = page.getByRole("dialog", { name: "Filtrer la collection" });
  await expect(dialog).toBeVisible();
  const box = (await dialog.boundingBox())!;
  const topEl = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("[role=dialog]") !== null, [
    box.x + box.width / 2,
    box.y + box.height / 2,
  ]);
  expect(topEl).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("à la souris, le geste lent n'est pas pris pour un glisser-déposer d'image", async ({ page }) => {
  const player = await createPlayer(page, "Souris");
  await signIn(page, player.email);
  await page.goto("/boosters/ouverture");
  const box = (await page.getByTestId("booster").boundingBox())!;
  const x = box.x + box.width / 2 - 110;
  const y = box.y + 230; // Sur l’image de l’enveloppe, sous la ligne à déchirer.
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let d = 0; d <= 240; d += 8) {
    await page.mouse.move(x + d, y);
    await page.waitForTimeout(12);
  }
  await page.mouse.up();
  await expect(page).toHaveURL(/\/boosters\/[a-z0-9]{20,}$/, { timeout: 15_000 });
});
