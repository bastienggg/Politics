import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Flame, Pencil, Shield } from "lucide-react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { EmblemAvatar, TabHeader } from "@/components/game/chrome";
import { db } from "@/lib/db";
import { EMBLEM_IDS, type Emblem } from "@/lib/game/config";
import { getPlayer } from "@/lib/game/player";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilPage() {
  const user = await getPlayer();
  const [cards, opened] = await Promise.all([
    db.userCard.count({ where: { userId: user.id, quantity: { gt: 0 } } }),
    db.booster.count({ where: { userId: user.id, openedAt: { not: null } } }),
  ]);
  const emblem = (EMBLEM_IDS as readonly string[]).includes(user.emblem ?? "") ? (user.emblem as Emblem) : "ballon";

  return (
    <>
      <TabHeader title="Profil" tokens={user.tokens} unread={user.unread} />
      <div className="flex flex-col gap-4 px-6 pb-5">
        <section className="flex items-center gap-4 rounded-[20px] bg-white p-4">
          <EmblemAvatar emblem={emblem} size={72} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-titre-s text-encre-900">{user.username}</span>
            <span className="text-corps-s text-encre-600">
              {cards} carte{cards > 1 ? "s" : ""} · {opened} booster{opened > 1 ? "s" : ""} ouvert{opened > 1 ? "s" : ""}
            </span>
          </div>
          <Link href="/bienvenue/profil" aria-label="Modifier le profil" className="flex size-10 items-center justify-center rounded-full bg-creux">
            <Pencil className="size-[18px]" />
          </Link>
        </section>
        <section className="flex items-center gap-3 rounded-[14px] bg-white px-4 py-3">
          <Flame className="size-6 text-kraft-700" />
          <span className="text-corps-m text-encre-900">
            Série de connexion : {user.loginStreak} jour{user.loginStreak > 1 ? "s" : ""}
          </span>
        </section>
        <nav className="flex flex-col divide-y divide-bordure rounded-[20px] bg-white">
          <Link href="/regles" className="flex items-center justify-between px-4 py-3.5 text-libelle-l text-encre-900">
            Règles et probabilités
            <ChevronRight className="size-5 text-encre-600" />
          </Link>
          {user.role === "admin" && (
            <Link href="/admin" className="flex items-center justify-between px-4 py-3.5 text-libelle-l text-encre-900">
              <span className="flex items-center gap-3">
                <Shield className="size-5" />
                Administration
              </span>
              <ChevronRight className="size-5 text-encre-600" />
            </Link>
          )}
          <SignOutButton />
        </nav>
      </div>
    </>
  );
}
