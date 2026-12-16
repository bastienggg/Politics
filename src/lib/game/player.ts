import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/session";

/** Joueur connecté, avec son solde lu en base (jamais depuis la session). */
export const getPlayer = cache(async () => {
  const user = await requireOnboardedUser();
  const fresh = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { tokens: true, loginStreak: true, username: true, emblem: true },
  });
  const unread = await db.notification.count({ where: { userId: user.id, readAt: null } });
  return { ...user, ...fresh, unread };
});
