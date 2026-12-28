import type { Metadata } from "next";
import { BackHeader } from "@/components/game/chrome";
import { DuplicateSeller } from "@/components/game/duplicate-seller";
import { getCatalogue, getOwned, toMini } from "@/lib/game/cards";
import { RARITIES } from "@/lib/game/config";
import { getPlayer } from "@/lib/game/player";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Vendre mes doublons" };

/** 22 Vendre mes doublons. */
export default async function DoublonsPage() {
  const user = await getPlayer();
  const [catalogue, owned] = await Promise.all([getCatalogue(), getOwned(user.id)]);
  const rows = catalogue.flatMap((card) => {
    const q = owned.get(card.id)?.quantity ?? 0;
    return q > 1 ? [{ card: toMini(card), extra: q - 1, price: RARITIES[card.rarity].quickSellPrice }] : [];
  });

  return (
    <>
      <BackHeader title="Vendre mes doublons" href="/collection" />
      <DuplicateSeller rows={rows} />
    </>
  );
}
