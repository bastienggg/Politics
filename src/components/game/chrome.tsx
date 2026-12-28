/* eslint-disable @next/next/no-img-element -- illustrations vectorielles du Figma */
import Link from "next/link";
import { Bell, ChevronLeft } from "lucide-react";
import { EMBLEMS, type Emblem } from "@/lib/game/config";
import { LinkHint } from "@/components/shared/link-hint";
import { cn } from "@/lib/utils";

/** Logo « Polictic’s » (composant Figma « Logo »). */
export function Logo({ tone = "encre", className }: { tone?: "encre" | "blanc"; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <img
        src={tone === "blanc" ? "/ui/hemicycle-blanc.svg" : "/ui/hemicycle-encre.svg"}
        alt=""
        className="h-[26px] w-[47px]"
      />
      <span className={cn("font-affiche text-affiche-m", tone === "blanc" ? "text-white" : "text-encre-900")}>
        Polictic’s
      </span>
    </span>
  );
}

export function TokenIcon({ size = 24 }: { size?: number }) {
  return <img src="/ui/jeton.svg" alt="" width={size} height={size} className="shrink-0" />;
}

export const formatTokens = (n: number) => n.toLocaleString("fr-FR").replace(/ /g, " ");

/** Solde de jetons (composant Figma « Solde »). */
export function Balance({ tokens }: { tokens: number }) {
  return (
    <span className="flex h-9 items-center gap-1.5 rounded-full bg-white pr-3.5 pl-[7px] text-libelle-m text-encre-900">
      <TokenIcon />
      <span>
        {formatTokens(tokens)}
        <span className="sr-only"> jetons</span>
      </span>
    </span>
  );
}

/** En-tête des onglets : titre, solde et cloche. */
export function TabHeader({ title, tokens, unread = 0 }: { title: string; tokens: number; unread?: number }) {
  return (
    <header className="flex items-center justify-between px-5 pt-2 pb-3">
      <h1 className="text-titre-l text-encre-900">{title}</h1>
      <div className="flex items-center gap-2">
        <Balance tokens={tokens} />
        <Link
          href="/notifications"
          aria-label={unread ? `Notifications, ${unread} non lue${unread > 1 ? "s" : ""}` : "Notifications"}
          className="relative flex size-10 items-center justify-center rounded-full bg-white text-encre-900"
        >
          <Bell className="size-5" strokeWidth={2} />
          {unread > 0 && <span className="absolute top-2 right-2.5 size-2.5 rounded-full border-2 border-white bg-erreur" />}
          <LinkHint />
        </Link>
      </div>
    </header>
  );
}

/** En-tête avec bouton retour (composant Figma « En-tête retour »). */
export function BackHeader({ title, href, dark = false }: { title: string; href: string; dark?: boolean }) {
  return (
    <header className="flex items-center gap-2 px-5 py-2">
      <Link
        href={href}
        aria-label="Retour"
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full",
          dark ? "bg-scene-2 text-white" : "bg-white text-encre-900",
        )}
      >
        <ChevronLeft className="size-[22px]" strokeWidth={1.83} />
        <LinkHint />
      </Link>
      <h1 className={cn("min-w-0 flex-1 truncate text-center text-titre-s", dark ? "text-white" : "text-encre-900")}>
        {title}
      </h1>
      <span className="size-11 shrink-0" />
    </header>
  );
}

/** Pastille d'emblème (avatar) : objet sur fond de couleur. */
export function EmblemAvatar({ emblem, size = 68 }: { emblem: Emblem; size?: number }) {
  return (
    <span
      className={cn("relative block shrink-0 overflow-hidden rounded-full", EMBLEMS[emblem].color)}
      style={{ width: size, height: size }}
    >
      <img
        src={`/ui/objets/${emblem}.svg`}
        alt=""
        className="absolute"
        style={{ left: "12.8%", top: "19%", width: "74.4%", height: "62%" }}
      />
    </span>
  );
}

/** Classes des boutons du Figma (« Bouton », styles Primaire, Kraft, Secondaire, Discret). */
export const button = {
  base: "inline-flex items-center justify-center gap-2 rounded-[14px] text-libelle-l transition disabled:pointer-events-none",
  primary: "bg-tampon-500 text-white hover:bg-tampon-700 disabled:bg-creux disabled:text-encre-600",
  kraft: "bg-kraft-300 text-encre-900 hover:bg-kraft-500",
  secondary: "border-[1.5px] border-bordure bg-white text-encre-900 hover:bg-papier",
  quiet: "text-tampon-500 hover:underline",
  l: "w-full px-6 py-4",
  m: "px-5 py-2.5",
};

/** Largeur de lecture des pages de formulaires et de listes, sur ordinateur. */
export const narrow = "lg:mx-auto lg:w-full lg:max-w-[720px]";

/** Grille de cartes : 3 colonnes sur téléphone, autant que la largeur permet au-delà. */
export const cardGrid =
  "grid grid-cols-3 justify-items-center gap-x-2 gap-y-3 max-[359px]:[zoom:0.84] md:grid-cols-[repeat(auto-fill,minmax(116px,1fr))] md:gap-x-3 md:gap-y-5";

/** Léger soulèvement des cartes au survol (souris uniquement). */
export const cardHover = "block rounded-[11px] transition duration-150 hover:-translate-y-1 focus-visible:-translate-y-1";
