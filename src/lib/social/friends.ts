import "server-only";
import { db } from "@/lib/db";
import { sendPush } from "@/lib/push";

/*
 * Amis : une ligne Friendship par paire. Demande (PENDING) puis amitié
 * (ACCEPTED). Si les deux joueurs se demandent mutuellement, l'amitié est
 * acceptée d'office.
 */

export const MAX_FRIENDS = 200;

export class FriendError extends Error {}

export type Relation =
  | { status: "self" }
  | { status: "none" }
  | { status: "friends"; id: string }
  | { status: "sent"; id: string }
  | { status: "received"; id: string };

export async function getRelation(userId: string, otherId: string): Promise<Relation> {
  if (userId === otherId) return { status: "self" };
  const f = await db.friendship.findFirst({
    where: {
      OR: [
        { requesterId: userId, addresseeId: otherId },
        { requesterId: otherId, addresseeId: userId },
      ],
    },
    select: { id: true, status: true, requesterId: true },
  });
  if (!f) return { status: "none" };
  if (f.status === "ACCEPTED") return { status: "friends", id: f.id };
  return f.requesterId === userId ? { status: "sent", id: f.id } : { status: "received", id: f.id };
}

async function countFriends(userId: string) {
  return db.friendship.count({
    where: { status: "ACCEPTED", OR: [{ requesterId: userId }, { addresseeId: userId }] },
  });
}

/** Demande d'ami (ou acceptation, si l'autre l'avait déjà demandé). */
export async function requestFriend(userId: string, targetId: string) {
  if (userId === targetId) throw new FriendError("Tu ne peux pas t’ajouter toi-même.");
  const [me, target] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId }, select: { username: true } }),
    db.user.findUnique({ where: { id: targetId }, select: { username: true, onboardedAt: true, banned: true } }),
  ]);
  if (!target?.onboardedAt || target.banned) throw new FriendError("Ce joueur est introuvable.");

  const relation = await getRelation(userId, targetId);
  if (relation.status === "friends") return { status: "friends" as const, id: relation.id };
  if (relation.status === "sent") return { status: "sent" as const, id: relation.id };
  if (relation.status === "received") return acceptFriend(userId, relation.id);

  if ((await countFriends(userId)) >= MAX_FRIENDS) throw new FriendError(`Tu as atteint ${MAX_FRIENDS} amis.`);
  const pending = await db.friendship.count({ where: { requesterId: userId, status: "PENDING" } });
  if (pending >= 50) throw new FriendError("Trop de demandes en attente. Patiente un peu.");

  const title = `${me.username} veut être ton ami`;
  const created = await db.friendship.create({
    data: { requesterId: userId, addresseeId: targetId },
    select: { id: true },
  });
  // Demander puis annuler en boucle ne doit pas inonder l'autre joueur : une alerte par jour.
  const alreadyTold = await db.notification.findFirst({
    where: { userId: targetId, type: "FRIEND_REQUEST", title, createdAt: { gt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    select: { id: true },
  });
  if (alreadyTold) return { status: "sent" as const, id: created.id };
  await db.notification.create({
    data: {
      userId: targetId,
      type: "FRIEND_REQUEST",
      title,
      body: "Accepte sa demande pour voir sa vitrine et sa progression.",
      href: "/amis",
    },
  });
  await sendPush(targetId, "amis", {
    title,
    body: "Touche pour répondre.",
    href: "/amis",
    tag: `ami-${userId}`,
  });
  return { status: "sent" as const, id: created.id };
}

export async function acceptFriend(userId: string, friendshipId: string) {
  const f = await db.friendship.findUnique({ where: { id: friendshipId } });
  if (!f || f.addresseeId !== userId || f.status !== "PENDING") throw new FriendError("Cette demande n’existe plus.");
  const me = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { username: true } });
  await db.$transaction([
    db.friendship.update({ where: { id: f.id }, data: { status: "ACCEPTED", respondedAt: new Date() } }),
    db.notification.create({
      data: {
        userId: f.requesterId,
        type: "FRIEND_ACCEPTED",
        title: `${me.username} a accepté ta demande`,
        body: "Vous êtes maintenant amis.",
        href: me.username ? `/joueurs/${encodeURIComponent(me.username)}` : "/amis",
      },
    }),
  ]);
  await sendPush(f.requesterId, "amis", {
    title: `${me.username} a accepté ta demande`,
    body: "Va voir sa vitrine !",
    href: me.username ? `/joueurs/${encodeURIComponent(me.username)}` : "/amis",
  });
  return { status: "friends" as const, id: f.id };
}

/** Refuser, annuler une demande ou retirer un ami : la ligne disparaît. */
export async function removeFriendship(userId: string, friendshipId: string) {
  await db.friendship.deleteMany({
    where: { id: friendshipId, OR: [{ requesterId: userId }, { addresseeId: userId }] },
  });
}

export type PlayerSummary = { id: string; username: string; emblem: string | null; cards: number };

async function withCardCounts(users: { id: string; username: string | null; emblem: string | null }[]) {
  if (!users.length) return [];
  const counts = await db.userCard.groupBy({
    by: ["userId"],
    where: { userId: { in: users.map((u) => u.id) }, quantity: { gt: 0 } },
    _count: { _all: true },
  });
  const map = new Map(counts.map((c) => [c.userId, c._count._all]));
  return users.map((u) => ({ id: u.id, username: u.username ?? "?", emblem: u.emblem, cards: map.get(u.id) ?? 0 }));
}

const playerSelect = { id: true, username: true, emblem: true } as const;

export async function listFriends(userId: string) {
  const rows = await db.friendship.findMany({
    where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
    select: { id: true, status: true, requesterId: true, requester: { select: playerSelect }, addressee: { select: playerSelect } },
    orderBy: { createdAt: "desc" },
  });
  const friends: { id: string; other: (typeof rows)[number]["requester"] }[] = [];
  const received: typeof friends = [];
  const sent: typeof friends = [];
  for (const r of rows) {
    const other = r.requesterId === userId ? r.addressee : r.requester;
    const item = { id: r.id, other };
    if (r.status === "ACCEPTED") friends.push(item);
    else if (r.requesterId === userId) sent.push(item);
    else received.push(item);
  }
  const summaries = new Map((await withCardCounts(rows.map((r) => (r.requesterId === userId ? r.addressee : r.requester)))).map((s) => [s.id, s]));
  const pick = (list: typeof friends) => list.map((f) => ({ friendshipId: f.id, player: summaries.get(f.other.id)! }));
  return {
    friends: pick(friends).sort((a, b) => b.player.cards - a.player.cards || a.player.username.localeCompare(b.player.username)),
    received: pick(received),
    sent: pick(sent),
  };
}

/** Recherche par pseudo (début du pseudo, sans tenir compte de la casse). */
export async function searchPlayers(userId: string, query: string) {
  const q = query.trim();
  if (q.length < 2) return [];
  const users = await db.user.findMany({
    where: {
      id: { not: userId },
      onboardedAt: { not: null },
      OR: [{ banned: false }, { banned: null }],
      username: { startsWith: q, mode: "insensitive" },
    },
    select: playerSelect,
    orderBy: { username: "asc" },
    take: 10,
  });
  return withCardCounts(users);
}

export async function countPendingRequests(userId: string) {
  return db.friendship.count({ where: { addresseeId: userId, status: "PENDING" } });
}
