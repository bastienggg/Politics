import { sql } from "./db";
import { createPlayer, expect, signIn, test } from "./fixtures";

test("vendre une carte au marché puis l'acheter avec un autre compte", async ({ page }) => {
  const seller = await createPlayer(page, "Vendeur", { cards: 3 });
  const buyer = await createPlayer(page, "Acheteur", { tokens: 500 });
  const [card] = await sql<{ slug: string; name: string; id: string }>(
    `SELECT p.slug, p.name, p.id FROM "UserCard" uc JOIN "Personality" p ON p.id = uc."personalityId"
     WHERE uc."userId" = $1 ORDER BY p."seatOrder" LIMIT 1`,
    [seller.id],
  );

  await signIn(page, seller.email);
  await page.goto(`/marche/vendre/${card.slug}`);
  await page.getByRole("button", { name: /Mettre en vente/ }).click();
  await expect(page).toHaveURL(/onglet=ventes/);
  const [listing] = await sql<{ id: string; price: number; fee: number }>(
    `SELECT id, price, fee FROM "Listing" WHERE "sellerId" = $1 AND status = 'ACTIVE'`,
    [seller.id],
  );
  expect(listing).toBeTruthy();

  await signIn(page, buyer.email);
  await page.goto(`/marche/${card.slug}`);
  await page.getByRole("button", { name: /^Acheter pour/ }).click();
  await page.getByRole("button", { name: "Confirmer l’achat" }).click();
  await expect(page).toHaveURL(new RegExp(`/achat/${listing.id}`));
  await expect(page.getByRole("heading", { name: "Elle est à toi" })).toBeVisible();

  // Le grand livre : débit de l'acheteur, crédit du vendeur moins la commission
  // (le solde inclut aussi le bonus de connexion du jour).
  const ledger = await sql<{ userId: string; type: string; amount: number }>(
    `SELECT "userId", type, amount FROM "TokenTransaction" WHERE "listingId" = $1 ORDER BY type`,
    [listing.id],
  );
  expect(ledger).toHaveLength(2);
  expect(ledger).toEqual(expect.arrayContaining([
    { userId: buyer.id, type: "MARKET_PURCHASE", amount: -listing.price },
    { userId: seller.id, type: "MARKET_SALE", amount: listing.price - listing.fee },
  ]));
  const [owned] = await sql<{ quantity: number }>(
    `SELECT quantity FROM "UserCard" WHERE "userId" = $1 AND "personalityId" = $2`,
    [buyer.id, card.id],
  );
  expect(owned.quantity).toBe(1);
});
