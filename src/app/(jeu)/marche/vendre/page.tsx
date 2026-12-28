import type { Metadata } from "next";
import { BackHeader, narrow } from "@/components/game/chrome";
import { SellPicker } from "@/components/market/sell-picker";
import { getCatalogue, getOwned, toMini } from "@/lib/game/cards";
import { getPlayer } from "@/lib/game/player";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Vendre une carte" };

/** Écran 29 Vendre, choisir une carte. */
export default async function VendrePage() {
  const user = await getPlayer();
  const [catalogue, owned] = await Promise.all([getCatalogue(), getOwned(user.id)]);
  const mine = catalogue.flatMap((card) => {
    const q = owned.get(card.id)?.quantity ?? 0;
    return q > 0 ? [{ card: toMini(card), quantity: q }] : [];
  });
  return (
    <div className={narrow}>
      <BackHeader title="Vendre une carte" href="/marche?onglet=ventes" />
      <SellPicker doubles={mine.filter((m) => m.quantity > 1)} singles={mine.filter((m) => m.quantity === 1)} />
    </div>
  );
}
