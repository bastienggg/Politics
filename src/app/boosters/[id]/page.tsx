import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RevealFlow } from "@/components/game/reveal";
import { db } from "@/lib/db";
import { getCatalogue, getOwned } from "@/lib/game/cards";
import { syncBoosters } from "@/lib/game/engine";
import { requireOnboardedUser } from "@/lib/session";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Dépouillement" };

/** 11 à 14 : révélation carte par carte, puis récapitulatif. */
export default async function BoosterRevealPage({ params }: PageProps<"/boosters/[id]">) {
  const { id } = await params;
  const user = await requireOnboardedUser();
  const booster = await db.booster.findFirst({
    where: { id, userId: user.id, openedAt: { not: null } },
    select: { kind: true, cards: { orderBy: { position: "asc" }, select: { personalityId: true, isNew: true } } },
  });
  if (!booster) notFound();

  const [catalogue, owned, status] = await Promise.all([getCatalogue(), getOwned(user.id), syncBoosters(user.id)]);
  const cards = booster.cards.flatMap((c) => {
    const card = catalogue.find((p) => p.id === c.personalityId);
    return card ? [{ card, isNew: c.isNew, quantity: owned.get(c.personalityId)?.quantity ?? 0 }] : [];
  });

  return <RevealFlow cards={cards} stock={status.stock} kind={booster.kind} />;
}
