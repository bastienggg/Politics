import type { Metadata } from "next";
import Link from "next/link";
import { CardMini } from "@/components/game/card-mini";
import { BackHeader, narrow } from "@/components/game/chrome";
import { WishButton } from "@/components/game/wish-button";
import { MarketSearch } from "@/components/market/market-search";
import { Price } from "@/components/market/market-ui";
import { type CardData, getCatalogue, getOwned } from "@/lib/game/cards";
import { SETS } from "@/lib/game/config";
import { getOffers } from "@/lib/game/market";
import { getPlayer } from "@/lib/game/player";
import { getWishlist } from "@/lib/game/wishlist";
import { cn } from "@/lib/utils";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Ma wishlist" };

const normalize = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const MAX_RESULTS = 20;

/** Cartes recherchées : ajout par nom, et prix quand elles sont au marché. */
export default async function WishlistPage({ searchParams }: PageProps<"/collection/wishlist">) {
  const user = await getPlayer();
  const { q: raw } = await searchParams;
  const q = typeof raw === "string" ? raw.slice(0, 60) : "";
  const query = normalize(q.trim());
  const [catalogue, owned, wishlist, offers] = await Promise.all([
    getCatalogue(),
    getOwned(user.id),
    getWishlist(user.id),
    getOffers(user.id),
  ]);
  const byId = new Map(catalogue.map((c) => [c.id, c]));
  const price = new Map(offers.map((o) => [o.personalityId, o.price]));
  const wished = wishlist.map((id) => byId.get(id)).filter((c) => c !== undefined);
  const found = query ? catalogue.filter((c) => !owned.has(c.id) && normalize(`${c.name} ${c.role ?? ""}`).includes(query)) : [];

  const row = (card: CardData) => {
    const p = price.get(card.id);
    return (
      <li key={card.id} className="flex items-center gap-3 rounded-[20px] bg-white p-3">
        <CardMini card={card} width={62} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="line-clamp-2 text-libelle-l text-encre-900">{card.name}</span>
          <span className="line-clamp-1 text-corps-s text-encre-600">{card.role ?? SETS[card.set].label}</span>
          {p !== undefined ? (
            <Link href={`/marche/${card.slug}`} className="flex items-center gap-2 text-libelle-m text-tampon-500">
              Au marché <Price value={p} size="s" />
            </Link>
          ) : (
            <span className="text-corps-s text-encre-600">Pas au marché en ce moment</span>
          )}
        </div>
        <WishButton compact id={card.id} name={card.name} wished={wishlist.includes(card.id)} />
      </li>
    );
  };

  return (
    <>
      <BackHeader title="Ma wishlist" href="/collection" />
      <div className={cn("flex flex-col gap-4 px-6 pt-1 pb-5", narrow)}>
        <p className="text-corps-m text-encre-600">
          Ajoute les cartes qui te manquent : on te prévient dès que l’une d’elles arrive au marché.
        </p>
        <MarketSearch initial={q} path="/collection/wishlist" />
        {query ? (
          found.length === 0 ? (
            <p className="py-8 text-center text-corps-m text-encre-600">
              Aucune carte manquante ne correspond à cette recherche.
            </p>
          ) : (
            <>
              <ul aria-label="Résultats" className="flex flex-col gap-2.5">
                {found.slice(0, MAX_RESULTS).map(row)}
              </ul>
              {found.length > MAX_RESULTS && (
                <p className="text-center text-corps-s text-encre-600">
                  {found.length - MAX_RESULTS} autres cartes : précise ta recherche.
                </p>
              )}
            </>
          )
        ) : wished.length === 0 ? (
          <p className="rounded-[20px] bg-white p-6 text-center text-corps-m text-encre-600">
            Ta wishlist est vide. Cherche une personnalité ci-dessus pour commencer.
          </p>
        ) : (
          <ul aria-label="Cartes recherchées" className="flex flex-col gap-2.5">
            {wished.map(row)}
          </ul>
        )}
      </div>
    </>
  );
}
