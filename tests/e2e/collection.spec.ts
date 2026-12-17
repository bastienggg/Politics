import { createPlayer, expect, signIn, test } from "./fixtures";

test("les filtres de la collection fonctionnent sur téléphone", async ({ page }) => {
  const player = await createPlayer(page, "Filtres", { cards: 30 });
  await signIn(page, player.email);
  await page.goto("/collection");

  await page.getByRole("link", { name: "Obtenues" }).click();
  await expect(page).toHaveURL(/vue=obtenues/);
  const grid = page.getByRole("list").first();
  await expect(grid.getByRole("listitem")).toHaveCount(30);

  await page.getByRole("button", { name: "Filtres" }).click();
  const sheet = page.getByRole("dialog", { name: "Filtrer la collection" });
  await expect(sheet.getByRole("button", { name: "Afficher 30 cartes" })).toBeInViewport();
  await sheet.getByRole("button", { name: "Légendaire" }).click();
  const apply = sheet.getByRole("button", { name: /^Afficher \d+ cartes?$|^Aucune carte$/ });
  const label = (await apply.textContent()) ?? "";
  const expected = label.startsWith("Aucune") ? 0 : Number(label.match(/\d+/)![0]);
  expect(expected).toBeLessThan(30);
  if (expected > 0) {
    await apply.click();
    await expect(page).toHaveURL(/rarete=LEGENDAIRE/);
    await expect(grid.getByRole("listitem")).toHaveCount(expected);
  }

  await page.goto("/collection?pays=ETATS_UNIS");
  await expect(page.getByRole("list").first().getByRole("listitem")).toHaveCount(6);
});
