import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackHeader, EmblemAvatar } from "@/components/game/chrome";
import { Hemicycle } from "@/components/game/hemicycle";
import { toEmblem } from "@/components/social/emblem";
import { FriendButton } from "@/components/social/friend-button";
import { StatTile } from "@/components/social/menu";
import { Showcase } from "@/components/social/showcase";
import { db } from "@/lib/db";
import { getCatalogue } from "@/lib/game/cards";
import { SIDES } from "@/lib/game/config";
import { getPlayer } from "@/lib/game/player";
import { getRelation } from "@/lib/social/friends";
import { getShowcaseIds } from "@/lib/social/showcase";

export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/joueurs/[pseudo]">): Promise<Metadata> {
  const { pseudo } = await params;
  return { title: decodeURIComponent(pseudo) };
}

const since = (d: Date) =>
  d.toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
    timeZone: "Europe/Paris",
  });

export default async function JoueurPage({
  params,
}: PageProps<"/joueurs/[pseudo]">) {
  const me = await getPlayer();
  const pseudo = decodeURIComponent((await params).pseudo);
  const player = await db.user.findFirst({
    where: {
      username: { equals: pseudo, mode: "insensitive" },
      onboardedAt: { not: null },
      OR: [{ banned: false }, { banned: null }],
    },
    select: { id: true, username: true, emblem: true, createdAt: true },
  });
  if (!player) notFound();

  const [owned, opened, friends, relation, showcaseIds, catalogue] =
    await Promise.all([
      db.userCard.findMany({
        where: { userId: player.id, quantity: { gt: 0 } },
        select: { personalityId: true },
      }),
      db.booster.count({
        where: { userId: player.id, openedAt: { not: null } },
      }),
      db.friendship.count({
        where: {
          status: "ACCEPTED",
          OR: [{ requesterId: player.id }, { addresseeId: player.id }],
        },
      }),
      getRelation(me.id, player.id),
      getShowcaseIds(player.id),
      getCatalogue(),
    ]);
  const has = new Set(owned.map((o) => o.personalityId));
  const byId = new Map(catalogue.map((c) => [c.id, c]));
  const showcase = showcaseIds
    .map((id) => byId.get(id))
    .filter((c) => c !== undefined);
  const seats = [...catalogue]
    .sort((a, b) => SIDES[a.side].order - SIDES[b.side].order)
    .map((c) => ({ side: c.side, owned: has.has(c.id) }));
  const isMe = relation.status === "self";

  return (
    <>
      <BackHeader
        title={player.username ?? "Joueur"}
        href={isMe ? "/profil" : "/amis"}
      />
      <div className="flex flex-col gap-5 px-6 pt-2 pb-5 lg:grid lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-x-10">
        <section className="flex items-center gap-4 lg:col-start-1">
          <EmblemAvatar emblem={toEmblem(player.emblem)} size={84} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-titre-l text-encre-900">
              {player.username}
            </span>
            <span className="text-corps-s text-encre-600">
              Joue depuis {since(player.createdAt)}
            </span>
          </div>
        </section>

        {!isMe && (
          <div className="lg:col-start-1">
            <FriendButton targetId={player.id} relation={relation} />
          </div>
        )}

        <div className="grid grid-cols-3 gap-2.5 lg:col-start-1">
          <StatTile
            value={has.size}
            label={has.size > 1 ? "personnalités" : "personnalité"}
          />
          <StatTile
            value={opened}
            label={opened > 1 ? "boosters" : "booster"}
          />
          <StatTile value={friends} label={friends > 1 ? "amis" : "ami"} />
        </div>

        <section className="flex flex-col gap-3 lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:rounded-[24px] lg:bg-white lg:p-6">
          <h2 className="text-titre-s text-encre-900">Vitrine</h2>
          <Showcase
            cards={showcase}
            empty={
              isMe
                ? "Ta vitrine est vide."
                : `${player.username} n’expose encore aucune carte.`
            }
          />
        </section>

        <section className="flex flex-col items-center gap-2 rounded-[20px] bg-white px-4 pt-5 pb-4 lg:col-start-1">
          <Hemicycle
            seats={seats}
            className="w-full max-w-[320px]"
            label={`Hémicycle : ${has.size} sièges occupés sur ${catalogue.length}`}
          />
          <p className="text-libelle-m text-encre-900">
            {has.size} sur {catalogue.length} personnalités ·{" "}
            {Math.round((has.size / catalogue.length) * 100)} %
          </p>
        </section>
      </div>
    </>
  );
}
