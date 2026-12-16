import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth/screen";
import { ProfileForm } from "@/components/game/profile-form";
import { EMBLEM_IDS, type Emblem } from "@/lib/game/config";
import { requireUser } from "@/lib/session";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Mon profil" };

/** 06 Pseudo et avatar. */
export default async function ProfilPage() {
  const user = await requireUser();
  const emblem = (EMBLEM_IDS as readonly string[]).includes(user.emblem ?? "") ? (user.emblem as Emblem) : "ballon";
  return (
    <AuthScreen title={user.onboardedAt ? "Modifier mon profil" : "Ton profil"} back={user.onboardedAt ? "/profil" : "/"}>
      <ProfileForm username={user.username ?? ""} emblem={emblem} editing={!!user.onboardedAt} />
    </AuthScreen>
  );
}
