import "server-only";
import webpush from "web-push";
import { db } from "@/lib/db";
import { isPushEndpoint } from "@/lib/push-endpoint";

/*
 * Notifications push (Web Push, clés VAPID). Elles arrivent sur l'appareil,
 * y compris sur l'app installée sur l'écran d'accueil (iOS 16.4 et plus).
 * Aucun e-mail n'est envoyé. Un échec d'envoi ne bloque jamais le jeu.
 */

export type PushKind = "boosters" | "ventes" | "amis" | "souhaits";

export type PushPayload = { title: string; body?: string; href?: string; tag?: string };

const PREF: Record<PushKind, "notifyBoosterReady" | "notifySales" | "notifyFriends" | "notifyWishlist"> = {
  boosters: "notifyBoosterReady",
  ventes: "notifySales",
  amis: "notifyFriends",
  souhaits: "notifyWishlist",
};

let configured: boolean | null = null;

export function pushConfigured() {
  if (configured === null) {
    const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
    configured = !!(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);
    if (configured) {
      webpush.setVapidDetails(VAPID_SUBJECT || "https://politics.bastienguitard.fr", VAPID_PUBLIC_KEY!, VAPID_PRIVATE_KEY!);
    }
  }
  return configured;
}

export function vapidPublicKey() {
  return pushConfigured() ? process.env.VAPID_PUBLIC_KEY! : null;
}

/** Envoie une notification à tous les appareils du joueur, s'il l'accepte pour ce type. */
export async function sendPush(userId: string, kind: PushKind, payload: PushPayload) {
  if (!pushConfigured()) return;
  try {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        notifyBoosterReady: true,
        notifySales: true,
        notifyFriends: true,
        notifyWishlist: true,
        banned: true,
        pushSubscriptions: { select: { id: true, endpoint: true, p256dh: true, auth: true } },
      },
    });
    if (!user || user.banned || !user[PREF[kind]]) return;
    const body = JSON.stringify(payload);
    await Promise.all(
      user.pushSubscriptions.filter((s) => isPushEndpoint(s.endpoint)).map(async (s) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, {
            TTL: 60 * 60 * 6,
            urgency: "normal",
            timeout: 10_000,
          });
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode;
          // Abonnement révoqué ou expiré : on l'oublie.
          if (status === 404 || status === 410) await db.pushSubscription.delete({ where: { id: s.id } }).catch(() => {});
          else console.error("[push] envoi échoué", status ?? e);
        }
      }),
    );
  } catch (e) {
    console.error("[push]", e);
  }
}

/** « Tes boosters sont prêts » : une seule fois par lot, pour les joueurs abonnés. */
export async function pushReadyBoosters(intervalMs: number, now = new Date()) {
  if (!pushConfigured()) return;
  const due = await db.$queryRaw<{ id: string }[]>`
    SELECT u.id FROM "user" u
    WHERE u."notifyBoosterReady" AND NOT COALESCE(u.banned, false)
      AND u."lastBoosterGrantAt" IS NOT NULL
      AND u."lastBoosterGrantAt" + ${intervalMs} * interval '1 millisecond' <= ${now}
      AND (u."boosterPushAt" IS NULL OR u."boosterPushAt" < u."lastBoosterGrantAt" + ${intervalMs} * interval '1 millisecond')
      AND EXISTS (SELECT 1 FROM "PushSubscription" s WHERE s."userId" = u.id)
    LIMIT 500`;
  for (const { id } of due) {
    await db.user.update({ where: { id }, data: { boosterPushAt: now } });
    await sendPush(id, "boosters", {
      title: "Tes boosters sont prêts",
      body: "Un nouveau lot t’attend. Viens les ouvrir !",
      href: "/boosters",
      tag: "boosters",
    });
  }
}
