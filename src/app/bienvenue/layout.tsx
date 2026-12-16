import { requireUser } from "@/lib/session";

// Étapes réservées aux comptes vérifiés, rendues à chaque requête.
export const instant = false;

export default async function BienvenueLayout({ children }: LayoutProps<"/bienvenue">) {
  await requireUser();
  return children;
}
