import type { Metadata } from "next";
import { OpeningScreen } from "@/components/game/opening";
import { BoosterKind } from "@/generated/prisma/enums";
import { syncBoosters } from "@/lib/game/engine";
import { requireOnboardedUser } from "@/lib/session";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Ouvrir un booster" };

export default async function OuverturePage({ searchParams }: PageProps<"/boosters/ouverture">) {
  const user = await requireOnboardedUser();
  const { stock } = await syncBoosters(user.id);
  const { type } = await searchParams;
  const kind = Object.values(BoosterKind).find((k) => k === type) ?? "CLASSIQUE";
  return <OpeningScreen stock={stock} kind={kind} />;
}
