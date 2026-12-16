import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth/screen";
import { ResetPasswordForm } from "@/components/auth/forms";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Nouveau mot de passe" };

export default function NouveauMotDePassePage() {
  return (
    <AuthScreen title="Nouveau mot de passe" back="/connexion">
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </AuthScreen>
  );
}
