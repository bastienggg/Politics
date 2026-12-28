import type { Metadata } from "next";
import { BookOpen, Mail, Tag, Users, Heart } from "lucide-react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { BackHeader, narrow } from "@/components/game/chrome";
import { MenuGroup, MenuLink } from "@/components/social/menu";
import { PrefToggle, PushToggle, SoundToggle } from "@/components/social/settings-toggles";
import { db } from "@/lib/db";
import { getPlayer } from "@/lib/game/player";
import { vapidPublicKey } from "@/lib/push";

export const instant = false;

export const metadata: Metadata = { title: "Réglages" };

export default async function ReglagesPage() {
  const user = await getPlayer();
  const prefs = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { notifyBoosterReady: true, notifySales: true, notifyFriends: true, notifyWishlist: true },
  });

  return (
    <div className={narrow}>
      <BackHeader title="Réglages" href="/profil" />
      <div className="flex flex-col gap-5 px-6 pt-2 pb-5">
        <MenuGroup title="Notifications">
          <PushToggle publicKey={vapidPublicKey()} />
          <PrefToggle pref="notifyBoosterReady" initial={prefs.notifyBoosterReady} icon={<Mail className="size-5" />} label="Boosters disponibles" />
          <PrefToggle pref="notifySales" initial={prefs.notifySales} icon={<Tag className="size-5" />} label="Ventes et alertes" />
          <PrefToggle pref="notifyWishlist" initial={prefs.notifyWishlist} icon={<Heart className="size-5" />} label="Wishlist" hint="Une carte recherchée arrive au marché." />
          <PrefToggle pref="notifyFriends" initial={prefs.notifyFriends} icon={<Users className="size-5" />} label="Amis" hint="Demandes et réponses." />
        </MenuGroup>
        <MenuGroup title="Son">
          <SoundToggle />
        </MenuGroup>
        <MenuGroup title="À propos">
          <MenuLink href="/regles" icon={<BookOpen className="size-5" />} label="Règles et probabilités" />
        </MenuGroup>
        <MenuGroup title="Session">
          <SignOutButton />
        </MenuGroup>
        <p className="text-center text-corps-s text-encre-600">Aucune notification n’est envoyée par e-mail.</p>
      </div>
    </div>
  );
}
