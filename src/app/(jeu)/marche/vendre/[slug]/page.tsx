import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CardMini } from "@/components/game/card-mini";
import { BackHeader, narrow } from "@/components/game/chrome";
import { PriceForm } from "@/components/market/price-form";
import { getCatalogue, getOwned } from "@/lib/game/cards";
import { GAME } from "@/lib/game/config";
import { getPriceStats, PRICE_MAX, PRICE_MIN } from "@/lib/game/market";
import { getPlayer } from "@/lib/game/player";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Fixer le prix" };

/** Écran 30 Vendre, fixer le prix. */
export default async function PrixPage({ params }: PageProps<"/marche/vendre/[slug]">) {
  const user = await getPlayer();
  const { slug } = await params;
  const card = (await getCatalogue()).find((c) => c.slug === slug);
  if (!card) notFound();
  const owned = await getOwned(user.id);
  if (!owned.has(card.id)) redirect("/marche/vendre");
  const stats = await getPriceStats(card.id, card.rarity);

  return (
    <div className={narrow}>
      <BackHeader title="Fixer le prix" href="/marche/vendre" />
      <div className="flex justify-center px-6 pb-3">
        <CardMini card={card} width={140} />
      </div>
      <PriceForm
        personalityId={card.id}
        initial={stats.average}
        stats={stats}
        feeRate={GAME.marketFeeRate}
        durations={[...GAME.listingDurationsDays]}
        min={PRICE_MIN}
        max={PRICE_MAX}
      />
    </div>
  );
}
