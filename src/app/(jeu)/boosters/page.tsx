import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Flame } from "lucide-react";
import { BoosterReady, Stock } from "@/components/game/booster-ready";
import { CardMini } from "@/components/game/card-mini";
import { TabHeader } from "@/components/game/chrome";
import { BoosterTimer } from "@/components/game/countdown";
import { db } from "@/lib/db";
import { getCatalogue } from "@/lib/game/cards";
import { GAME } from "@/lib/game/config";
import { claimDailyReward, syncBoosters } from "@/lib/game/engine";
import { getPlayer } from "@/lib/game/player";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Boosters" };

/** 08 Boosters, prêt à ouvrir / 09 Boosters, en attente. */
export default async function BoostersPage() {
  const user = await getPlayer();
  const [status, daily, last] = await Promise.all([
    syncBoosters(user.id),
    claimDailyReward(user.id),
    // Le dernier type choisi reste sélectionné.
    db.booster.findFirst({
      where: { userId: user.id, openedAt: { not: null } },
      orderBy: { openedAt: "desc" },
      select: { kind: true },
    }),
  ]);
  const tokens = user.tokens + (daily.grantedToday ?? 0);

  return (
    <>
      <TabHeader title="Boosters" tokens={tokens} unread={user.unread} />
      <div className="flex flex-1 flex-col gap-3.5 px-6 pt-1 pb-5 lg:gap-5">
        {daily.grantedToday && (
          <p
            role="status"
            className="rounded-[14px] bg-succes-fond px-4 py-3 text-libelle-s text-succes"
          >
            +{daily.grantedToday} jetons : bonus de connexion du jour{" "}
            {daily.streak}.
          </p>
        )}
        {status.stock > 0 ? (
          <BoosterReady stock={status.stock} nextAt={status.nextAt?.toISOString() ?? null} initialKind={last?.kind ?? "CLASSIQUE"} />
        ) : (
          <Waiting nextAt={status.nextAt} userId={user.id} />
        )}
        <Link
          href="/profil"
          className="flex items-center gap-3 rounded-[14px] bg-white px-4 py-3"
        >
          <Flame className="size-6 shrink-0 text-kraft-700" strokeWidth={2} />
          <span className="flex-1 text-corps-m text-encre-900">
            {daily.streak} jour{daily.streak > 1 ? "s" : ""} d’affilée. Demain :
            +{daily.tomorrowReward} jetons.
          </span>
          <ChevronRight className="size-[18px] text-encre-600" />
        </Link>
      </div>
    </>
  );
}

async function Waiting({
  nextAt,
  userId,
}: {
  nextAt: Date | null;
  userId: string;
}) {
  const last = await db.booster.findFirst({
    where: { userId, openedAt: { not: null } },
    orderBy: { openedAt: "desc" },
    select: {
      cards: { orderBy: { position: "asc" }, select: { personalityId: true } },
    },
  });
  const catalogue = await getCatalogue();
  const recent = (last?.cards ?? [])
    .map((c) => catalogue.find((p) => p.id === c.personalityId))
    .filter((c) => c !== undefined)
    .slice(0, 3);

  return (
    <>
      {nextAt && (
        <BoosterTimer
          at={nextAt.toISOString()}
          intervalMs={GAME.boosterIntervalMs}
        />
      )}
      <div className="flex items-center justify-between">
        <p className="text-libelle-l text-encre-900">Aucun booster en stock</p>
        <Stock stock={0} />
      </div>
      {recent.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-titre-s text-encre-900">Tes dernières cartes</h2>
          <div className="flex gap-2.5">
            {recent.map((card) => (
              <Link key={card.id} href={`/collection/${card.slug}`}>
                <CardMini card={card} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
