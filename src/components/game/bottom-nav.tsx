"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Layers, Mail, Store, User, Users } from "lucide-react";
import { LinkHint } from "@/components/shared/link-hint";
import { cn } from "@/lib/utils";
import { Logo } from "./chrome";

const TABS = [
  { href: "/boosters", label: "Boosters", Icon: Mail },
  { href: "/collection", label: "Collection", Icon: Layers },
  { href: "/marche", label: "Marché", Icon: Store },
  { href: "/profil", label: "Profil", Icon: User },
] as const;

function isActive(pathname: string, href: string) {
  return (
    pathname === href ||
    pathname.startsWith(`${href}/`) ||
    (href === "/profil" && (pathname.startsWith("/amis") || pathname.startsWith("/joueurs/")))
  );
}

/** Barre d'onglets (composant Figma « Navigation ») : téléphone et tablette. */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto flex w-full max-w-[430px] gap-1 bg-white px-3 pt-2 drop-shadow-[0_-8px_15px_#1e123838] md:max-w-[560px] md:rounded-t-[24px] lg:hidden"
      style={{ paddingBottom: "max(22px, env(safe-area-inset-bottom))" }}
    >
      {TABS.map(({ href, label, Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className="flex flex-1 flex-col items-center justify-center gap-[3px] transition"
          >
            <span className={cn("rounded-full px-4 py-1", active ? "bg-tampon-100 text-tampon-700" : "text-encre-600")}>
              <Icon className="size-6" strokeWidth={2} />
            </span>
            <span className={cn("text-libelle-xs", active ? "text-tampon-700" : "text-encre-600")}>{label}</span>
            <LinkHint />
          </Link>
        );
      })}
    </nav>
  );
}

/** Navigation latérale : ordinateur (1024 px et plus). */
export function SideNav({ unread = 0 }: { unread?: number }) {
  const pathname = usePathname();
  const links = [
    ...TABS,
    { href: "/amis", label: "Amis", Icon: Users },
    { href: "/notifications", label: "Notifications", Icon: Bell },
  ];
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col gap-8 border-r border-bordure bg-white px-5 py-7 lg:flex"
    >
      <Link href="/boosters" className="px-2">
        <Logo />
      </Link>
      <ul className="flex flex-col gap-1">
        {links.map(({ href, label, Icon }) => {
          // « Amis » a sa propre entrée : le profil n'est actif que sur ses pages.
          const active = href === "/profil" ? pathname === "/profil" || pathname.startsWith("/profil/") || pathname.startsWith("/joueurs/") : isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-libelle-l transition",
                  active ? "bg-tampon-100 text-tampon-700" : "text-encre-900 hover:bg-papier",
                )}
              >
                <Icon className="size-[22px]" strokeWidth={2} />
                <span className="flex-1">{label}</span>
                <LinkHint />
                {href === "/notifications" && unread > 0 && (
                  <span className="rounded-full bg-erreur px-2 py-0.5 text-libelle-xs text-white">{unread}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
