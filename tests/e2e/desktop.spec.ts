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
