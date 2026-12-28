import Link from "next/link";
import { cn } from "@/lib/utils";
import { LinkHint } from "@/components/shared/link-hint";
import { formatTokens, TokenIcon } from "@/components/game/chrome";

/** Onglets « Acheter » / « Mes ventes » (écrans 23 et 31). */
export function MarketTabs({ active }: { active: "acheter" | "ventes" }) {
  const tab = (on: boolean) =>
    cn("flex h-10 flex-1 items-center justify-center rounded-[11px] text-libelle-m transition", on ? "bg-white text-encre-900 shadow-sm" : "text-encre-600");
  return (
    <nav aria-label="Marché" className="flex gap-1 rounded-[14px] bg-creux p-1">
      <Link href="/marche" aria-current={active === "acheter" ? "page" : undefined} className={tab(active === "acheter")}>
        Acheter
        <LinkHint />
      </Link>
      <Link href="/marche?onglet=ventes" aria-current={active === "ventes" ? "page" : undefined} className={tab(active === "ventes")}>
        Mes ventes
        <LinkHint />
      </Link>
    </nav>
  );
}

/** Montant en jetons avec la pièce. */
export function Price({ value, size = "m", className }: { value: number; size?: "s" | "m" | "l"; className?: string }) {
  const icon = size === "l" ? 30 : size === "m" ? 20 : 16;
  const text = size === "l" ? "font-affiche text-affiche-l" : size === "m" ? "text-titre-s" : "text-libelle-m";
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-encre-900", className)}>
      <TokenIcon size={icon} />
      <span className={text}>{formatTokens(value)}</span>
      <span className="sr-only"> jetons</span>
    </span>
  );
}

/** Temps restant avant l'expiration d'une annonce, en clair. */
export function expiresIn(date: Date, now = Date.now()) {
  const ms = date.getTime() - now;
  if (ms <= 0) return "Expirée";
  const h = Math.ceil(ms / 3_600_000);
  if (h >= 24) {
    const d = Math.round(h / 24);
    return `Expire dans ${d} jour${d > 1 ? "s" : ""}`;
  }
  if (ms >= 3_600_000) return `Expire dans ${h} h`;
  return `Expire dans ${Math.max(1, Math.round(ms / 60_000))} min`;
}

export const sheetPanel =
  "flex max-h-[90dvh] w-full max-w-[430px] outline-none overscroll-contain flex-col gap-5 overflow-y-auto rounded-t-[28px] bg-papier px-6 pt-3 md:max-w-[480px] lg:max-h-[85dvh] lg:rounded-[28px] lg:pt-6 lg:shadow-2xl";
