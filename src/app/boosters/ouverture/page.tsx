import type { Metadata } from "next";
import { OpeningScreen } from "@/components/game/opening";
import { syncBoosters } from "@/lib/game/engine";
import { requireOnboardedUser } from "@/lib/session";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Ouvrir un booster" };

export default async function OuverturePage() {
  const user = await requireOnboardedUser();
  const { stock } = await syncBoosters(user.id);
  return <OpeningScreen stock={stock} />;
}
