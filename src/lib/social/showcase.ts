import "server-only";
import { db } from "@/lib/db";

/** Nombre de cartes exposées dans la vitrine d'un joueur. */
export const SHOWCASE_SIZE = 6;

/** Identifiants des cartes exposées, dans l'ordre, encore possédées par le joueur. */
export async function getShowcaseIds(userId: string) {
  const slots = await db.showcaseSlot.findMany({
    where: { userId, personality: { owners: { some: { userId, quantity: { gt: 0 } } } } },
    select: { personalityId: true },
    orderBy: { position: "asc" },
  });
  return slots.map((s) => s.personalityId);
}

export async function setShowcase(userId: string, personalityIds: string[]) {
  const ids = [...new Set(personalityIds)].slice(0, SHOWCASE_SIZE);
  const owned = await db.userCard.findMany({
    where: { userId, personalityId: { in: ids }, quantity: { gt: 0 } },
    select: { personalityId: true },
  });
  const ok = new Set(owned.map((o) => o.personalityId));
  const kept = ids.filter((id) => ok.has(id));
  await db.$transaction([
    db.showcaseSlot.deleteMany({ where: { userId } }),
    db.showcaseSlot.createMany({ data: kept.map((personalityId, position) => ({ userId, personalityId, position })) }),
  ]);
  return kept.length;
}
