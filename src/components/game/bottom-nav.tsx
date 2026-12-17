"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, Mail, Store, User } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/boosters", label: "Boosters", Icon: Mail },
  { href: "/collection", label: "Collection", Icon: Layers },
  { href: "/marche", label: "Marché", Icon: Store },
  { href: "/profil", label: "Profil", Icon: User },
] as const;

/** Barre d'onglets (composant Figma « Navigation »). */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto flex w-full max-w-[430px] gap-1 bg-white px-3 pt-2 drop-shadow-[0_-8px_15px_#1e123838]"
      style={{ paddingBottom: "max(22px, env(safe-area-inset-bottom))" }}
    >
      {TABS.map(({ href, label, Icon }) => {
        const active =
          pathname === href ||
          pathname.startsWith(`${href}/`) ||
          (href === "/profil" && (pathname.startsWith("/amis") || pathname.startsWith("/joueurs/")));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className="flex flex-1 flex-col items-center justify-center gap-[3px]"
          >
            <span className={cn("rounded-full px-4 py-1", active ? "bg-tampon-100 text-tampon-700" : "text-encre-600")}>
              <Icon className="size-6" strokeWidth={2} />
            </span>
            <span className={cn("text-libelle-xs", active ? "text-tampon-700" : "text-encre-600")}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
