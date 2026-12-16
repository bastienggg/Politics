import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth/screen";
import { LoginForm } from "@/components/auth/forms";
import { socialProviders } from "@/lib/auth-providers";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Se connecter" };

export default function ConnexionPage() {
  return (
    <AuthScreen title="Se connecter" back="/">
      <Suspense>
        <LoginForm social={socialProviders()} />
      </Suspense>
    </AuthScreen>
  );
}
