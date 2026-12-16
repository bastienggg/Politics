import type { Metadata } from "next";
import { Store } from "lucide-react";
import { TabHeader } from "@/components/game/chrome";
import { getPlayer } from "@/lib/game/player";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Marché" };

export default async function MarchePage() {
  const user = await getPlayer();
  return (
    <>
      <TabHeader title="Marché" tokens={user.tokens} unread={user.unread} />
      <div className="mx-6 flex flex-col items-center gap-3 rounded-[20px] bg-white p-8 text-center">
        <Store className="size-10 text-tampon-500" />
        <h2 className="text-titre-s text-encre-900">Le marché ouvre bientôt</h2>
        <p className="text-corps-m text-encre-600">
          Tu pourras y vendre tes doublons à d’autres joueurs. En attendant, la vente rapide est dans ta collection.
        </p>
      </div>
    </>
  );
}
