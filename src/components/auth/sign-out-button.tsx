"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await authClient.signOut();
        router.replace("/");
        router.refresh();
      }}
      className="flex w-full items-center gap-3 px-4 py-3.5 text-libelle-l text-erreur"
    >
      <LogOut className="size-5" />
      Se déconnecter
    </button>
  );
}
