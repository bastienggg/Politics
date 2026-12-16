import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth/screen";
import { ForgotPasswordForm } from "@/components/auth/forms";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function MotDePassePage() {
  return (
    <AuthScreen title="Mot de passe oublié" back="/connexion">
      <ForgotPasswordForm />
    </AuthScreen>
  );
}
