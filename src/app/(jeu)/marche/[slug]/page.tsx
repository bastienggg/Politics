import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/game/card";
import { BackHeader, EmblemAvatar } from "@/components/game/chrome";
import { WishButton } from "@/components/game/wish-button";
import { BuyPanel } from "@/components/market/buy-panel";
import { PriceChart } from "@/components/market/price-chart";
import { expiresIn, Price } from "@/components/market/market-ui";
import { db } from "@/lib/db";
import { getCatalogue, getOwned } from "@/lib/game/cards";
import { EMBLEMS, type Emblem } from "@/lib/game/config";
import { getPriceStats } from "@/lib/game/market";
import { getPlayer } from "@/lib/game/player";
import { getWishlist } from "@/lib/game/wishlist";
import { cn } from "@/lib/utils";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/marche/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const card = (await getCatalogue()).find((c) => c.slug === slug);
  return { title: card ? `${card.name} au marché` : "Annonce" };
}

/** Écrans 25 Détail d'une annonce, 26 confirmer, 28 solde insuffisant. */
export default async function AnnoncePage({
  params,
  searchParams,
}: PageProps<"/marche/[slug]">) {
  const user = await getPlayer();
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const card = (await getCatalogue()).find((c) => c.slug === slug);
  if (!card) notFound();

  const [offers, stats, owned, wishlist] = await Promise.all([
    db.listing.findMany({
      where: {
        personalityId: card.id,
        status: "ACTIVE",
        expiresAt: { gt: new Date() },
        sellerId: { not: user.id },
      },
      orderBy: [{ price: "asc" }, { createdAt: "asc" }],
      take: 20,
      select: {
        id: true,
        price: true,
        expiresAt: true,
        seller: {
          select: {
            username: true,
            emblem: true,
            _count: { select: { listings: { where: { status: "SOLD" } } } },
          },
        },
      },
    }),
    getPriceStats(card.id, card.rarity),
    getOwned(user.id),
    getWishlist(user.id),
  ]);
  const chosen = offers.find((o) => o.id === sp.offre) ?? offers[0];
  const emblemOf = (e: string | null): Emblem =>
    e && e in EMBLEMS ? (e as Emblem) : "micro";

  return (
    <>
      <BackHeader title="Annonce" href="/marche" />
      <div className="flex flex-col gap-3 px-6 pb-5 lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-x-12">
        <div className="flex justify-center pb-1 lg:sticky lg:top-6">
          <Card card={card} width={228} priority />
        </div>
        <div className="flex flex-col gap-3 lg:max-w-[560px]">
          {offers.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-[20px] bg-white p-5 text-center">
              <p className="text-libelle-l text-encre-900">
                Plus aucune offre pour cette carte
              </p>
              <p className="text-corps-m text-encre-600">
                Elle vient peut-être d’être achetée. Reviens plus tard.
              </p>
              <Link
                href="/marche"
                className="py-1 text-libelle-m text-tampon-500"
              >
                Retour au marché
              </Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {offers.map((o) => {
                const on = o.id === chosen.id;
                return (
                  <li key={o.id}>
                    <Link
                      href={`/marche/${slug}?offre=${o.id}`}
                      replace
                      scroll={false}
                      aria-current={on ? "true" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-[20px] border-2 bg-white p-3",
                        on ? "border-tampon-500" : "border-transparent",
                      )}
                    >
                      <EmblemAvatar
                        emblem={emblemOf(o.seller.emblem)}
                        size={40}
                      />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-libelle-l text-encre-900">
                          {o.seller.username ?? "Joueur"}
                        </span>
                        <span className="text-corps-s text-encre-600">
                          {o.seller._count.listings} vente
                          {o.seller._count.listings > 1 ? "s" : ""},{" "}
                          {expiresIn(o.expiresAt).toLowerCase()}
                        </span>
                      </span>
                      <Price value={o.price} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          <PriceChart stats={stats} />
          {!owned.has(card.id) && (
            <WishButton
              id={card.id}
              name={card.name}
              wished={wishlist.includes(card.id)}
            />
          )}
          {chosen && (
            <BuyPanel
              listingId={chosen.id}
              price={chosen.price}
              balance={user.tokens}
              card={card}
            />
          )}
        </div>
      </div>
    </>
  );
}
