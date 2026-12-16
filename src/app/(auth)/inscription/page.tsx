import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth/screen";
import { SignUpForm } from "@/components/auth/forms";
import { socialProviders } from "@/lib/auth-providers";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Créer un compte" };

export default function InscriptionPage() {
  return (
    <AuthScreen title="Créer un compte" back="/">
      <SignUpForm social={socialProviders()} />
    </AuthScreen>
  );
}
