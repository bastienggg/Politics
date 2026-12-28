import type { Metadata } from "next";
import Link from "next/link";
import { Check, Plus, SearchX } from "lucide-react";
import { CardMini } from "@/components/game/card-mini";
import { button, TabHeader } from "@/components/game/chrome";
import { CancelListingButton } from "@/components/market/cancel-listing";
import { MarketSearch } from "@/components/market/market-search";
import { expiresIn, MarketTabs, Price } from "@/components/market/market-ui";
import { db } from "@/lib/db";
import { getCatalogue, getOwned } from "@/lib/game/cards";
import { getOffers, settleExpiredListings } from "@/lib/game/market";
import { getPlayer } from "@/lib/game/player";
import { getWishlist } from "@/lib/game/wishlist";
import { cn } from "@/lib/utils";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Marché" };

const SORTS = { recentes: "Récentes", prix: "Moins chères", legendaires: "Légendaires", manquantes: "Il me manque", wishlist: "Ma wishlist" } as const;
type Sort = keyof typeof SORTS;

/** Écrans 23 Marché, 24 aucun résultat et 31 Mes ventes. */
export default async function MarchePage({ searchParams }: PageProps<"/marche">) {
  const user = await getPlayer();
  const sp = await searchParams;
  await settleExpiredListings();
  const onglet = sp.onglet === "ventes" ? "ventes" : "acheter";

  return (
    <>
      <TabHeader title="Marché" tokens={user.tokens} unread={user.unread} />
      <div className="flex flex-col gap-4 px-6 pb-5">
        <MarketTabs active={onglet} />
        {onglet === "acheter" ? (
          <BuyTab
            userId={user.id}
            q={typeof sp.q === "string" ? sp.q.slice(0, 60) : ""}
            sort={typeof sp.tri === "string" && sp.tri in SORTS ? (sp.tri as Sort) : "recentes"}
          />
        ) : (
          <SalesTab userId={user.id} added={typeof sp.nouvelle === "string" ? sp.nouvelle : undefined} />
        )}
      </div>
    </>
  );
}

const normalize = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

async function BuyTab({ userId, q, sort }: { userId: string; q: string; sort: Sort }) {
  const [catalogue, offers, owned, wishlist] = await Promise.all([
    getCatalogue(),
    getOffers(userId),
    getOwned(userId),
    getWishlist(userId),
  ]);
  const byId = new Map(catalogue.map((c) => [c.id, c]));
  const query = normalize(q.trim());

  let rows = offers.flatMap((o) => {
    const card = byId.get(o.personalityId);
    return card ? [{ ...o, card }] : [];
  });
  if (query) rows = rows.filter((r) => normalize(r.card.name).includes(query));
  if (sort === "legendaires") rows = rows.filter((r) => r.card.rarity === "LEGENDAIRE");
  if (sort === "manquantes") rows = rows.filter((r) => !owned.has(r.card.id));
  if (sort === "wishlist") rows = rows.filter((r) => wishlist.includes(r.card.id));
  rows.sort((a, b) => (sort === "prix" ? a.price - b.price : b.latest.getTime() - a.latest.getTime()));

  const chip = (on: boolean) =>
    cn(
      "inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-libelle-m transition",
      on ? "bg-encre-900 text-white" : "border-[1.5px] border-bordure bg-white text-encre-900",
    );
  const href = (tri: Sort) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (tri !== "recentes") p.set("tri", tri);
    const s = p.toString();
    return s ? `/marche?${s}` : "/marche";
  };

  return (
    <>
      <MarketSearch initial={q} sort={sort} />
      <div className="-mx-6 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none]">
        {(Object.keys(SORTS) as Sort[]).map((s) => (
          <Link key={s} href={href(s)} scroll={false} className={chip(sort === s)}>
            {SORTS[s]}
          </Link>
        ))}
      </div>
      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-2 py-10 text-center">
          <span className="flex size-[86px] items-center justify-center rounded-full bg-white text-tampon-500">
            <SearchX className="size-9" />
          </span>
          <h2 className="text-titre-s text-encre-900">Aucune annonce en ce moment</h2>
          <p className="text-corps-m text-encre-600">
            {q || sort !== "recentes"
              ? "Personne ne vend de carte qui corresponde. Reviens un peu plus tard."
              : "Personne n’a encore mis de carte en vente. Lance-toi avec tes doublons !"}
          </p>
          {q || sort !== "recentes" ? (
            <Link href="/marche" className={cn(button.base, button.secondary, button.m)}>
              Voir toutes les annonces
            </Link>
          ) : (
            <Link href="/marche/vendre" className={cn(button.base, button.primary, button.m)}>
              Vendre une carte
            </Link>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] lg:gap-4">
          {rows.map((r) => (
            <li key={r.personalityId}>
              <Link href={`/marche/${r.card.slug}`} className="flex flex-col items-center gap-2.5 rounded-[20px] bg-white px-3 pt-3.5 pb-3">
                <CardMini card={r.card} width={116} />
                <span className="flex w-full items-center justify-between gap-1">
                  <Price value={r.price} />
                  <span className="text-corps-s text-encre-600">
                    {r.count} offre{r.count > 1 ? "s" : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

async function SalesTab({ userId, added }: { userId: string; added?: string }) {
  const [catalogue, listings] = await Promise.all([
    getCatalogue(),
    db.listing.findMany({
      where: { sellerId: userId },
      orderBy: { createdAt: "desc" },
      take: 40,
      select: {
        id: true,
        personalityId: true,
        price: true,
        fee: true,
        status: true,
        expiresAt: true,
        buyer: { select: { username: true } },
      },
    }),
  ]);
  const byId = new Map(catalogue.map((c) => [c.id, c]));
  const active = listings.filter((l) => l.status === "ACTIVE");
  const closed = listings.filter((l) => l.status !== "ACTIVE");
  const addedCard = added && active.some((l) => l.personalityId === added) ? byId.get(added) : undefined;

  const row = (l: (typeof listings)[number], action?: React.ReactNode) => {
    const card = byId.get(l.personalityId);
    if (!card) return null;
    const status =
      l.status === "ACTIVE" ? (
        <span className="text-corps-s text-encre-600">{expiresIn(l.expiresAt)}</span>
      ) : l.status === "SOLD" ? (
        <span className="text-corps-s text-succes">
          Vendue à {l.buyer?.username ?? "un joueur"}, tu as reçu {l.price - l.fee}
        </span>
      ) : (
        <span className="text-corps-s text-encre-600">{l.status === "EXPIRED" ? "Expirée" : "Retirée"}, carte rendue</span>
      );
    return (
      <li key={l.id} className="flex items-center gap-3 rounded-[20px] bg-white p-3">
        <CardMini card={card} width={62} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="line-clamp-2 text-libelle-l text-encre-900">{card.name}</span>
          <Price value={l.price} size="s" />
          {status}
        </div>
        {action}
      </li>
    );
  };

  return (
    <>
      {addedCard && (
        <p role="status" className="flex items-center gap-2 rounded-[14px] bg-succes-fond px-4 py-3 text-libelle-m text-succes">
          <Check className="size-5 shrink-0" />
          {addedCard.name} est en vente.
        </p>
      )}
      <Link href="/marche/vendre" className={cn(button.base, button.primary, button.l)}>
        <Plus className="size-[22px]" />
        Vendre une carte
      </Link>
      <section className="flex flex-col gap-2.5">
        <h2 className="text-titre-s text-encre-900">En cours</h2>
        {active.length === 0 ? (
          <p className="rounded-[20px] bg-white p-5 text-center text-corps-m text-encre-600">Aucune annonce en cours.</p>
        ) : (
          <ul className="flex flex-col gap-2.5">{active.map((l) => row(l, <CancelListingButton id={l.id} />))}</ul>
        )}
      </section>
      {closed.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <h2 className="text-titre-s text-encre-900">Terminées</h2>
          <ul className="flex flex-col gap-2.5">{closed.map((l) => row(l))}</ul>
        </section>
      )}
    </>
  );
}
