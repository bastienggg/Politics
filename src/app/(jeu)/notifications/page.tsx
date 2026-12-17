import type { Metadata } from "next";
import Link from "next/link";
import { Bell, ChevronRight } from "lucide-react";
import { BackHeader, narrow } from "@/components/game/chrome";
import { db } from "@/lib/db";
import { getPlayer } from "@/lib/game/player";
import { cn } from "@/lib/utils";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Notifications" };

const when = (d: Date) =>
  d.toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

export default async function NotificationsPage() {
  const user = await getPlayer();
  const items = await db.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, title: true, body: true, href: true, readAt: true, createdAt: true },
  });
  // Ouvrir la page vaut lecture.
  if (items.some((n) => !n.readAt)) {
    await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  }

  return (
    <div className={narrow}>
      <BackHeader title="Notifications" href="/boosters" />
      <div className="flex flex-col gap-2.5 px-6 pt-2">
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-[20px] bg-white p-8 text-center">
            <Bell className="size-8 text-encre-400" />
            <p className="text-corps-m text-encre-600">Aucune notification pour le moment.</p>
          </div>
        ) : (
          items.map((n) => {
            const content = (
              <>
                <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-tampon-500")} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-libelle-m text-encre-900">{n.title}</span>
                  {n.body && <span className="text-corps-s text-encre-600">{n.body}</span>}
                  <span className="text-corps-s text-encre-400">{when(n.createdAt)}</span>
                </span>
                {n.href && <ChevronRight className="mt-1 size-5 shrink-0 text-encre-600" />}
              </>
            );
            return n.href ? (
              <Link key={n.id} href={n.href} className="flex gap-3 rounded-[14px] bg-white p-3.5">
                {content}
              </Link>
            ) : (
              <div key={n.id} className="flex gap-3 rounded-[14px] bg-white p-3.5">
                {content}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
