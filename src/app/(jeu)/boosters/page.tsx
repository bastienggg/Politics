/* eslint-disable @next/next/no-img-element -- illustration vectorielle du Figma */
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Flame, Mail } from "lucide-react";
import { BoosterEnvelope } from "@/components/game/booster";
import { CardMini } from "@/components/game/card-mini";
import { button, TabHeader } from "@/components/game/chrome";
import { BoosterTimer, NextBoosterIn } from "@/components/game/countdown";
import { db } from "@/lib/db";
import { getCatalogue } from "@/lib/game/cards";
import { GAME } from "@/lib/game/config";
import { claimDailyReward, syncBoosters } from "@/lib/game/engine";
import { getPlayer } from "@/lib/game/player";
import { cn } from "@/lib/utils";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Boosters" };

/** 08 Boosters, prêt à ouvrir / 09 Boosters, en attente. */
export default async function BoostersPage() {
  const user = await getPlayer();
  const [status, daily] = await Promise.all([
    syncBoosters(user.id),
    claimDailyReward(user.id),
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
          <Ready stock={status.stock} nextAt={status.nextAt} />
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

function Stock({ stock }: { stock: number }) {
  return (
    <div
      className="flex gap-[5px]"
      aria-label={`${stock} boosters sur ${GAME.maxStoredBoosters}`}
    >
      {Array.from({ length: GAME.maxStoredBoosters }, (_, i) =>
        i < stock ? (
          <span
            key={i}
            className="flex h-9 w-[27px] items-center justify-center rounded-[6px] border-[1.5px] border-kraft-700 bg-kraft-500 text-encre-900"
          >
            <Mail className="size-[18px]" strokeWidth={2} />
          </span>
        ) : (
          <span
            key={i}
            className="h-9 w-[27px] rounded-[6px] border-[1.5px] border-dashed border-encre-400"
          />
        ),
      )}
    </div>
  );
}

function Ready({ stock, nextAt }: { stock: number; nextAt: Date | null }) {
  return (
    <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:gap-12 lg:rounded-[28px] lg:bg-white lg:p-8">
      <div className="relative -mx-6 flex h-[392px] items-start justify-center overflow-hidden pt-3 lg:mx-0 lg:flex-1">
        <img
          src="/ui/hemicycle-fond.svg"
          alt=""
          className="pointer-events-none absolute top-[-10px] left-1/2 h-[287.5px] w-[560px] max-w-none -translate-x-1/2"
        />
        <Link
          href="/boosters/ouverture"
          aria-label="Ouvrir un booster"
          className="relative transition active:scale-95"
        >
          <BoosterEnvelope />
        </Link>
      </div>
      <div className="flex flex-col gap-3.5 lg:w-[380px] lg:gap-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-0.5">
            <p className="text-titre-s text-encre-900">
              {stock} booster{stock > 1 ? "s" : ""} en stock
            </p>
            <p className="text-corps-m text-encre-600">
              {nextAt ? (
                <NextBoosterIn at={nextAt.toISOString()} />
              ) : (
                "Stock plein, minuteur en pause"
              )}
            </p>
          </div>
          <Stock stock={stock} />
        </div>
        <Link
          href="/boosters/ouverture"
          className={cn(button.base, button.primary, button.l)}
        >
          <Mail className="size-[22px]" strokeWidth={2} />
          Dépouiller un booster
        </Link>
      </div>
    </div>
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
