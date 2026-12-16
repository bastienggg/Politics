import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth/screen";
import { OtpForm } from "@/components/auth/forms";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Vérifie ton e-mail" };

export default function VerificationPage() {
  return (
    <AuthScreen title="Vérifie ton e-mail" back="/inscription">
      <Suspense>
        <OtpForm />
      </Suspense>
    </AuthScreen>
  );
}
