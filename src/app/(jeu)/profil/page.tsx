import type { Metadata } from "next";
import Link from "next/link";
import { Flame, Pencil, Settings, Shield, Tag, Users, Heart } from "lucide-react";
import { EmblemAvatar, TabHeader } from "@/components/game/chrome";
import { toEmblem } from "@/components/social/emblem";
import { MenuGroup, MenuLink, StatTile } from "@/components/social/menu";
import { Showcase } from "@/components/social/showcase";
import { db } from "@/lib/db";
import { getCatalogue } from "@/lib/game/cards";
import { getPlayer } from "@/lib/game/player";
import { countPendingRequests } from "@/lib/social/friends";
import { getShowcaseIds } from "@/lib/social/showcase";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Profil" };

const since = (d: Date) =>
  d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Paris",
  });

export default async function ProfilPage() {
  const user = await getPlayer();
  const [cards, opened, friends, pending, selling, showcaseIds, catalogue] =
    await Promise.all([
      db.userCard.count({ where: { userId: user.id, quantity: { gt: 0 } } }),
      db.booster.count({ where: { userId: user.id, openedAt: { not: null } } }),
      db.friendship.count({
        where: {
          status: "ACCEPTED",
          OR: [{ requesterId: user.id }, { addresseeId: user.id }],
        },
      }),
      countPendingRequests(user.id),
      db.listing.count({ where: { sellerId: user.id, status: "ACTIVE" } }),
      getShowcaseIds(user.id),
      getCatalogue(),
    ]);
  const byId = new Map(catalogue.map((c) => [c.id, c]));
  const showcase = showcaseIds
    .map((id) => byId.get(id))
    .filter((c) => c !== undefined);

  return (
    <>
      <TabHeader title="Profil" tokens={user.tokens} unread={user.unread} />
      <div className="flex flex-col gap-5 px-6 pb-5 lg:grid lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-x-10">
        <section className="flex items-center gap-4 lg:col-start-1">
          <EmblemAvatar emblem={toEmblem(user.emblem)} size={84} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-titre-l text-encre-900">
              {user.username}
            </span>
            <span className="text-corps-s text-encre-600">
              Membre depuis le {since(user.createdAt)}
            </span>
            <span className="mt-0.5 flex items-center gap-1 text-corps-s text-kraft-700">
              <Flame className="size-4" /> Série : {user.loginStreak} jour
              {user.loginStreak > 1 ? "s" : ""}
            </span>
          </div>
          <Link
            href="/bienvenue/profil"
            aria-label="Modifier le profil"
            className="flex size-10 items-center justify-center rounded-full bg-white"
          >
            <Pencil className="size-[18px]" />
          </Link>
        </section>

        <div className="grid grid-cols-3 gap-2.5 lg:col-start-1">
          <StatTile
            value={cards}
            label={cards > 1 ? "personnalités" : "personnalité"}
          />
          <StatTile
            value={opened}
            label={opened > 1 ? "boosters" : "booster"}
          />
          <StatTile value={friends} label={friends > 1 ? "amis" : "ami"} />
        </div>

        <section className="flex flex-col gap-3 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:rounded-[24px] lg:bg-white lg:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-titre-s text-encre-900">Ma vitrine</h2>
            <Link
              href="/profil/vitrine"
              className="-my-3 -mr-3 p-3 text-libelle-m text-tampon-500"
            >
              {showcase.length ? "Modifier" : "Composer"}
            </Link>
          </div>
          <Showcase
            cards={showcase}
            empty={
              <>
                Expose tes plus belles cartes : tes amis les verront sur ton
                profil.{" "}
                <Link
                  href="/profil/vitrine"
                  className="text-tampon-500 underline"
                >
                  Composer ma vitrine
                </Link>
              </>
            }
          />
        </section>

        <div className="lg:col-start-1">
          <MenuGroup>
            <MenuLink
              href="/amis"
              icon={<Users className="size-5" />}
              label="Amis"
              detail={
                pending > 0 ? (
                  <span className="rounded-full bg-tampon-500 px-2 py-0.5 text-libelle-xs text-white">
                    {pending} demande{pending > 1 ? "s" : ""}
                  </span>
                ) : (
                  friends || undefined
                )
              }
            />
            <MenuLink
              href="/collection/wishlist"
              icon={<Heart className="size-5" />}
              label="Ma wishlist"
            />
            <MenuLink
              href="/marche?onglet=ventes"
              icon={<Tag className="size-5" />}
              label="Mes ventes"
              detail={selling ? `${selling} en cours` : undefined}
            />
            <MenuLink
              href="/profil/reglages"
              icon={<Settings className="size-5" />}
              label="Réglages"
            />
            {user.role === "admin" && (
              <MenuLink
                href="/admin"
                icon={<Shield className="size-5" />}
                label="Administration"
              />
            )}
          </MenuGroup>
        </div>
      </div>
    </>
  );
}
