import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/** Session de la requête courante (mise en cache pour le rendu). */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/** Exige une session valide (et un compte non banni), sinon renvoie vers la connexion. */
export async function requireUser() {
  const session = await getSession();
  if (!session || session.user.banned) redirect("/connexion");
  return session.user;
}

/** Exige un compte terminé (pseudo et emblème choisis). */
export async function requireOnboardedUser() {
  const user = await requireUser();
  if (!user.onboardedAt) redirect("/bienvenue/profil");
  return user;
}

/**
 * Exige un administrateur. À appeler dans chaque page ET chaque action
 * serveur de l'espace admin : le layout seul ne protège pas les actions.
 */
export async function requireAdmin() {
  const user = await requireUser();
  // 404 plutôt que 403 : on ne révèle pas l'existence de l'espace admin.
  if (user.role !== "admin") notFound();
  return user;
}
