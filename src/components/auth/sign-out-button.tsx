"use client";

import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  return (
    <button
      type="button"
      onClick={async () => {
        await authClient.signOut();
        // Rechargement complet : vide les pages du joueur gardées en cache.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- rechargement voulu (cache de session)
        window.location.assign("/");
      }}
      className="flex w-full items-center gap-3 px-4 py-3.5 text-libelle-l text-erreur"
    >
      <LogOut className="size-5" />
      Se déconnecter
    </button>
  );
}
