/* eslint-disable @next/next/no-img-element -- illustration vectorielle du Figma */
import { PlaySound } from "@/components/game/play-sound";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/game/card";
import { button, formatTokens } from "@/components/game/chrome";
import { db } from "@/lib/db";
import { getCatalogue, getOwned } from "@/lib/game/cards";
import { getPlayer } from "@/lib/game/player";
import { cn } from "@/lib/utils";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Achat réussi" };

/** Écran 27 Achat réussi. */
export default async function AchatPage({ params }: PageProps<"/achat/[id]">) {
  const user = await getPlayer();
  const { id } = await params;
  const listing = await db.listing.findFirst({
    where: { id, buyerId: user.id, status: "SOLD" },
    select: { personalityId: true },
  });
  if (!listing) notFound();
  const [catalogue, owned] = await Promise.all([getCatalogue(), getOwned(user.id)]);
  const card = catalogue.find((c) => c.id === listing.personalityId);
  if (!card) notFound();

  return (
    <main className="relative flex flex-1 flex-col items-center overflow-hidden px-6">
      <img src="/ui/hemicycle-fond.svg" alt="" aria-hidden className="pointer-events-none absolute top-24 left-1/2 h-[287.5px] w-[560px] max-w-none -translate-x-1/2 opacity-60" />
      <PlaySound sound="coin" />
      <h1 className="relative pt-12 pb-4 font-affiche text-affiche-xl">Elle est à toi</h1>
      <Card card={card} width={270} priority className="relative" />
      <p className="relative pt-6 text-center text-corps-l text-kraft-300">
        {owned.size} personnalité{owned.size > 1 ? "s" : ""} sur {catalogue.length}. Il te reste {formatTokens(user.tokens)} jetons.
      </p>
      <div className="relative mt-auto flex w-full flex-col items-center gap-2 pt-6" style={{ paddingBottom: "max(34px, env(safe-area-inset-bottom))" }}>
        <Link href={`/collection/${card.slug}`} className={cn(button.base, button.kraft, button.l)}>
          Voir ma collection
        </Link>
        <Link href="/marche" className="py-2 text-libelle-l text-white">
          Retour au marché
        </Link>
      </div>
    </main>
  );
}
