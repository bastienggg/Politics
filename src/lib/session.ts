import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/** Session de la requête courante (mise en cache pour le rendu). */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/** Exige une session valide, sinon renvoie vers la connexion. */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/connexion");
  return session.user;
}

/** Exige un compte terminé (pseudo et emblème choisis). */
export async function requireOnboardedUser() {
  const user = await requireUser();
  if (!user.onboardedAt) redirect("/bienvenue/profil");
  return user;
}
