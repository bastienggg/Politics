import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

// Les écrans de compte lisent la session : rendus à chaque requête.
export const instant = false;

/** Un joueur déjà connecté n'a rien à faire ici, sauf finir sa vérification. */
export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const session = await getSession();
  if (session?.user.emailVerified) redirect(session.user.onboardedAt ? "/boosters" : "/bienvenue/profil");
  return children;
}
