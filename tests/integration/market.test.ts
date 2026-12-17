import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { buyListing, cancelListing, createListing, InsufficientTokensError, MarketError, settleExpiredListings } from "@/lib/game/market";
import { giveCards, makeUser, quantityOf, resetDb, seedCatalogue, tokensOf } from "./helpers";

let cardId: string;

beforeEach(async () => {
  await resetDb();
  cardId = (await seedCatalogue())[0].id;
});

describe("mise en vente", () => {
  it("retire la carte de la collection pendant l'annonce", async () => {
    const seller = await makeUser("Vendeur");
    await giveCards(seller.id, cardId, 2);
    await createListing(seller.id, cardId, 50, 1);
    expect(await quantityOf(seller.id, cardId)).toBe(1);
  });

  it("refuse une carte qu'on ne possède pas", async () => {
    const seller = await makeUser("Vendeur");
    await expect(createListing(seller.id, cardId, 50, 1)).rejects.toThrow(MarketError);
  });

  it.each([0, -5, 1.5, 100_001])("refuse le prix %s", async (price) => {
    const seller = await makeUser("Vendeur");
    await giveCards(seller.id, cardId, 1);
    await expect(createListing(seller.id, cardId, price, 1)).rejects.toThrow("Prix invalide.");
    expect(await quantityOf(seller.id, cardId)).toBe(1);
  });

  it("refuse une durée hors liste", async () => {
    const seller = await makeUser("Vendeur");
    await giveCards(seller.id, cardId, 1);
    await expect(createListing(seller.id, cardId, 10, 365)).rejects.toThrow("Durée invalide.");
  });

  it("ne vend pas deux fois la même carte unique en parallèle", async () => {
    const seller = await makeUser("Vendeur");
    await giveCards(seller.id, cardId, 1);
    const results = await Promise.allSettled([createListing(seller.id, cardId, 10, 1), createListing(seller.id, cardId, 10, 1)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await quantityOf(seller.id, cardId)).toBe(0);
  });
});

describe("retrait", () => {
  it("rend la carte au vendeur", async () => {
    const seller = await makeUser("Vendeur");
    await giveCards(seller.id, cardId, 1);
    const { id } = await createListing(seller.id, cardId, 50, 1);
    await cancelListing(seller.id, id);
    expect(await quantityOf(seller.id, cardId)).toBe(1);
  });

  it("interdit de retirer l'annonce d'un autre", async () => {
    const [seller, other] = [await makeUser("Vendeur"), await makeUser("Intrus")];
    await giveCards(seller.id, cardId, 1);
    const { id } = await createListing(seller.id, cardId, 50, 1);
    await expect(cancelListing(other.id, id)).rejects.toThrow("Annonce introuvable.");
    expect((await db.listing.findUniqueOrThrow({ where: { id } })).status).toBe("ACTIVE");
  });
});

describe("achat", () => {
  it("transfère jetons et carte, moins la commission", async () => {
    const [seller, buyer] = [await makeUser("Vendeur", 0), await makeUser("Acheteur", 100)];
    await giveCards(seller.id, cardId, 1);
    const { id } = await createListing(seller.id, cardId, 40, 1);
    await buyListing(buyer.id, id);
    const listing = await db.listing.findUniqueOrThrow({ where: { id } });
    expect(listing.status).toBe("SOLD");
    expect(await tokensOf(buyer.id)).toBe(60);
    expect(await tokensOf(seller.id)).toBe(40 - listing.fee);
    expect(await quantityOf(buyer.id, cardId)).toBe(1);
    expect(await db.notification.count({ where: { userId: seller.id, type: "LISTING_SOLD" } })).toBe(1);
  });

  it("refuse un solde insuffisant et indique le manque", async () => {
    const [seller, buyer] = [await makeUser("Vendeur"), await makeUser("Acheteur", 10)];
    await giveCards(seller.id, cardId, 1);
    const { id } = await createListing(seller.id, cardId, 40, 1);
    const err = await buyListing(buyer.id, id).catch((e) => e);
    expect(err).toBeInstanceOf(InsufficientTokensError);
    expect(err.missing).toBe(30);
    expect(await tokensOf(buyer.id)).toBe(10);
  });

  it("interdit d'acheter sa propre annonce", async () => {
    const seller = await makeUser("Vendeur", 1000);
    await giveCards(seller.id, cardId, 1);
    const { id } = await createListing(seller.id, cardId, 40, 1);
    await expect(buyListing(seller.id, id)).rejects.toThrow("propre annonce");
  });

  it("une seule vente quand deux acheteurs payent en même temps", async () => {
    const seller = await makeUser("Vendeur");
    const [a, b] = [await makeUser("Alpha", 100), await makeUser("Beta", 100)];
    await giveCards(seller.id, cardId, 1);
    const { id } = await createListing(seller.id, cardId, 40, 1);
    const results = await Promise.allSettled([buyListing(a.id, id), buyListing(b.id, id)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await tokensOf(a.id)) + (await tokensOf(b.id))).toBe(160);
  });

  it("refuse une annonce expirée", async () => {
    const [seller, buyer] = [await makeUser("Vendeur"), await makeUser("Acheteur", 100)];
    await giveCards(seller.id, cardId, 1);
    const { id } = await createListing(seller.id, cardId, 40, 1);
    await db.listing.update({ where: { id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await expect(buyListing(buyer.id, id)).rejects.toThrow("plus disponible");
  });
});

describe("expiration", () => {
  it("clôt l'annonce et rend la carte", async () => {
    const seller = await makeUser("Vendeur");
    await giveCards(seller.id, cardId, 1);
    const { id } = await createListing(seller.id, cardId, 40, 1);
    await db.listing.update({ where: { id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await settleExpiredListings();
    expect((await db.listing.findUniqueOrThrow({ where: { id } })).status).toBe("EXPIRED");
    expect(await quantityOf(seller.id, cardId)).toBe(1);
  });
});
