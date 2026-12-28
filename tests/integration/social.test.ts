import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { acceptFriend, FriendError, getRelation, listFriends, removeFriendship, requestFriend, searchPlayers } from "@/lib/social/friends";
import { getShowcaseIds, setShowcase, SHOWCASE_SIZE } from "@/lib/social/showcase";
import { giveCards, makeUser, resetDb, seedCatalogue } from "./helpers";

beforeEach(resetDb);

describe("amis", () => {
  it("demande puis acceptation, avec notifications", async () => {
    const [a, b] = [await makeUser("Alice"), await makeUser("Bob")];
    const sent = await requestFriend(a.id, b.id);
    expect(sent.status).toBe("sent");
    expect((await getRelation(b.id, a.id)).status).toBe("received");
    await acceptFriend(b.id, sent.id);
    expect((await getRelation(a.id, b.id)).status).toBe("friends");
    expect(await db.notification.count({ where: { userId: b.id, type: "FRIEND_REQUEST" } })).toBe(1);
    expect(await db.notification.count({ where: { userId: a.id, type: "FRIEND_ACCEPTED" } })).toBe(1);
    expect((await listFriends(a.id)).friends.map((f) => f.player.username)).toEqual(["Bob"]);
  });

  it("demander puis annuler en boucle n'envoie qu'une alerte", async () => {
    const [a, b] = [await makeUser("Alice"), await makeUser("Bob")];
    for (let i = 0; i < 3; i++) await removeFriendship(a.id, (await requestFriend(a.id, b.id)).id);
    expect(await db.notification.count({ where: { userId: b.id } })).toBe(1);
  });

  it("deux demandes croisées valent amitié", async () => {
    const [a, b] = [await makeUser("Alice"), await makeUser("Bob")];
    await requestFriend(a.id, b.id);
    expect((await requestFriend(b.id, a.id)).status).toBe("friends");
    expect(await db.friendship.count()).toBe(1);
  });

  it("seul le destinataire peut accepter", async () => {
    const [a, b, c] = [await makeUser("Alice"), await makeUser("Bob"), await makeUser("Chloe")];
    const { id } = await requestFriend(a.id, b.id);
    await expect(acceptFriend(a.id, id)).rejects.toThrow(FriendError);
    await expect(acceptFriend(c.id, id)).rejects.toThrow(FriendError);
    expect((await db.friendship.findUniqueOrThrow({ where: { id } })).status).toBe("PENDING");
  });

  it("un tiers ne peut pas supprimer une amitié", async () => {
    const [a, b, c] = [await makeUser("Alice"), await makeUser("Bob"), await makeUser("Chloe")];
    const { id } = await requestFriend(a.id, b.id);
    await removeFriendship(c.id, id);
    expect(await db.friendship.count()).toBe(1);
    await removeFriendship(b.id, id);
    expect(await db.friendship.count()).toBe(0);
  });

  it("refuse soi-même et les joueurs bannis", async () => {
    const [a, banned] = [await makeUser("Alice"), await makeUser("Banni")];
    await db.user.update({ where: { id: banned.id }, data: { banned: true } });
    await expect(requestFriend(a.id, a.id)).rejects.toThrow(FriendError);
    await expect(requestFriend(a.id, banned.id)).rejects.toThrow("introuvable");
  });

  it("la recherche exclut le joueur lui-même, les bannis et ne renvoie pas d'e-mail", async () => {
    const a = await makeUser("Alice");
    await makeUser("Alain");
    const banned = await makeUser("Albert");
    await db.user.update({ where: { id: banned.id }, data: { banned: true } });
    const found = await searchPlayers(a.id, "al");
    expect(found.map((p) => p.username)).toEqual(["Alain"]);
    expect(Object.keys(found[0])).not.toContain("email");
  });
});

describe("vitrine", () => {
  it("garde l'ordre choisi et ignore les cartes non possédées", async () => {
    const cat = await seedCatalogue();
    const user = await makeUser("Alice");
    await giveCards(user.id, cat[0].id, 1);
    await giveCards(user.id, cat[1].id, 1);
    const n = await setShowcase(user.id, [cat[1].id, cat[5].id, cat[0].id]);
    expect(n).toBe(2);
    expect(await getShowcaseIds(user.id)).toEqual([cat[1].id, cat[0].id]);
  });

  it(`plafonne à ${SHOWCASE_SIZE} cartes`, async () => {
    const cat = await seedCatalogue();
    const user = await makeUser("Alice");
    for (const c of cat) await giveCards(user.id, c.id, 1);
    expect(await setShowcase(user.id, cat.map((c) => c.id))).toBe(SHOWCASE_SIZE);
  });

  it("une carte vendue disparaît de la vitrine", async () => {
    const cat = await seedCatalogue();
    const user = await makeUser("Alice");
    await giveCards(user.id, cat[0].id, 1);
    await setShowcase(user.id, [cat[0].id]);
    await giveCards(user.id, cat[0].id, 0);
    expect(await getShowcaseIds(user.id)).toEqual([]);
  });
});
