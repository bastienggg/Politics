import type { Metadata } from "next";
import { BackHeader } from "@/components/game/chrome";
import { ShowcaseEditor } from "@/components/social/showcase-editor";
import { getCatalogue, getOwned, toMini } from "@/lib/game/cards";
import { getPlayer } from "@/lib/game/player";
import { getShowcaseIds, SHOWCASE_SIZE } from "@/lib/social/showcase";

export const instant = false;

export const metadata: Metadata = { title: "Ma vitrine" };

const RANK = { LEGENDAIRE: 0, EPIQUE: 1, RARE: 2, COMMUNE: 3 } as const;

export default async function VitrinePage() {
  const user = await getPlayer();
  const [catalogue, owned, ids] = await Promise.all([getCatalogue(), getOwned(user.id), getShowcaseIds(user.id)]);
  // Les plus rares d'abord : ce sont celles qu'on a envie de montrer.
  const cards = catalogue.filter((c) => owned.has(c.id)).sort((a, b) => RANK[a.rarity] - RANK[b.rarity] || a.number - b.number).map(toMini);

  return (
    <>
      <BackHeader title="Ma vitrine" href="/profil" />
      <div className="flex flex-col gap-4 px-6 pt-2">
        <p className="text-corps-m text-encre-600">
          Choisis jusqu’à {SHOWCASE_SIZE} cartes à exposer sur ton profil. Tes amis et les autres joueurs les verront.
        </p>
        <ShowcaseEditor cards={cards} initial={ids} max={SHOWCASE_SIZE} />
      </div>
    </>
  );
}
