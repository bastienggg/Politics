import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { GAME } from "@/lib/game/config";
import { openBooster } from "@/lib/game/engine";
import { buyListing, cancelListing, createListing } from "@/lib/game/market";
import { setWished, WishlistError } from "@/lib/game/wishlist";
import { giveCards, makeUser, resetDb, seedCatalogue } from "./helpers";

let catalogue: Awaited<ReturnType<typeof seedCatalogue>>;
beforeEach(async () => {
  await resetDb();
  catalogue = await seedCatalogue();
});
const alerts = (userId: string) => db.notification.findMany({ where: { userId, type: "WISHLIST_LISTED" } });

describe("wishlist", () => {
  it("ajoute, retire, et supporte les doubles clics", async () => {
    const user = await makeUser("Fan");
    await Promise.all([setWished(user.id, catalogue[0].id, true), setWished(user.id, catalogue[0].id, true)]);
    expect(await db.wishlistItem.count()).toBe(1);
    await setWished(user.id, catalogue[0].id, false);
    expect(await db.wishlistItem.count()).toBe(0);
  });

  it("refuse une carte inconnue et plafonne la liste", async () => {
    const user = await makeUser("Fan");
    await expect(setWished(user.id, "inconnue", true)).rejects.toThrow(WishlistError);
    await db.personality.createMany({
      data: Array.from({ length: GAME.maxWishlist }, (_, i) => ({
        slug: `x-${i}`, name: `X ${i}`, shortName: `X${i}`, side: "CENTRE" as const, era: "CINQUIEME_REPUBLIQUE" as const, rarity: "COMMUNE" as const,
      })),
    });
    const extra = await db.personality.findMany({ where: { slug: { startsWith: "x-" } } });
    await db.wishlistItem.createMany({ data: extra.map((p) => ({ userId: user.id, personalityId: p.id })) });
    await expect(setWished(user.id, catalogue[0].id, true)).rejects.toThrow("pleine");
  });

  it("prévient les autres joueurs une seule fois, jamais le vendeur", async () => {
    const [seller, fan] = [await makeUser("Vendeur"), await makeUser("Fan")];
    const card = catalogue[0];
    await giveCards(seller.id, card.id, 3);
    await setWished(fan.id, card.id, true);
    await setWished(seller.id, card.id, true);
    const { id } = await createListing(seller.id, card.id, 50, 1);
    await cancelListing(seller.id, id);
    await createListing(seller.id, card.id, 40, 1);
    expect(await alerts(seller.id)).toHaveLength(0);
    const got = await alerts(fan.id);
    expect(got).toHaveLength(1);
    expect(got[0].href).toBe(`/marche/${card.slug}`);
  });

  it("retire la carte de la liste une fois achetée ou tirée", async () => {
    const [seller, fan] = [await makeUser("Vendeur"), await makeUser("Fan", 100)];
    await giveCards(seller.id, catalogue[0].id, 1);
    await db.wishlistItem.createMany({ data: catalogue.map((c) => ({ userId: fan.id, personalityId: c.id })) });
    const { id } = await createListing(seller.id, catalogue[0].id, 50, 1);
    await buyListing(fan.id, id);
    expect(await db.wishlistItem.count()).toBe(catalogue.length - 1);

    await db.booster.create({ data: { userId: fan.id } });
    const booster = await openBooster(fan.id, "ITALIE");
    const drawn = await db.boosterCard.findMany({ where: { boosterId: booster } });
    expect(await db.wishlistItem.count({ where: { personalityId: { in: drawn.map((d) => d.personalityId) } } })).toBe(0);
    expect((await db.booster.findUniqueOrThrow({ where: { id: booster } })).kind).toBe("ITALIE");
  });
});
