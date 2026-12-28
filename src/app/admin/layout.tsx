import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin Politics" }, robots: { index: false } };

// Back-office rendu à chaque requête, après vérification du rôle.
export const instant = false;

const nav = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/cartes", label: "Cartes" },
  { href: "/admin/utilisateurs", label: "Utilisateurs" },
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();

  return (
    <div className="flex min-h-full flex-1 flex-col bg-papier md:flex-row">
      <aside className="flex flex-col gap-6 bg-encre-900 p-6 text-white md:w-60 md:shrink-0">
        <Link href="/admin" className="font-affiche text-affiche-s">
          Politics <span className="text-kraft-500">admin</span>
        </Link>
        <nav className="flex gap-2 md:flex-col">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-carte px-3 py-2 text-libelle-m text-tampon-100 hover:bg-white/10"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <p className="mt-auto hidden text-corps-s text-tampon-100 md:block">{admin.email}</p>
      </aside>
      <main className="flex flex-1 flex-col gap-6 p-6 md:p-10">{children}</main>
    </div>
  );
}
