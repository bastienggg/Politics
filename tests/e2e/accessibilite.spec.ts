import { readFileSync } from "node:fs";
import { createPlayer, expect, signIn, test } from "./fixtures";

const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const PAGES = ["/boosters", "/boosters/ouverture", "/collection", "/collection/doublons", "/marche", "/marche/vendre", "/profil", "/profil/vitrine", "/profil/reglages", "/amis", "/notifications", "/regles"];

test.use({ bypassCSP: true, reducedMotion: "reduce" } as object);

test("aucun défaut d'accessibilité détectable (WCAG 2.2 AA) sur les écrans du jeu", async ({ page }) => {
  test.setTimeout(90_000);
  const player = await createPlayer(page, "Axe", { cards: 12 });
  await signIn(page, player.email);
  const found: string[] = [];
  for (const path of PAGES) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await page.evaluate(axe);
    const ids = await page.evaluate(async () => {
      type Axe = { run: (d: Document, o: object) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> };
      const { violations } = await (window as unknown as { axe: Axe }).axe.run(document, {
        runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      });
      return violations.map((v) => `${v.id} (${v.nodes[0].target.join(" ")})`);
    });
    found.push(...ids.map((id) => `${path} : ${id}`));
  }
  expect(found).toEqual([]);
});
