import Link from "next/link";
import { ChevronRight } from "lucide-react";

/** Ligne de menu blanche (Figma « Profil » / « Réglages »). */
export function MenuLink({ href, icon, label, detail }: { href: string; icon: React.ReactNode; label: string; detail?: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-3 px-4 py-3.5">
      <span className="text-encre-900">{icon}</span>
      <span className="flex-1 text-libelle-l text-encre-900">{label}</span>
      {detail && <span className="text-corps-s text-encre-600">{detail}</span>}
      <ChevronRight className="size-5 text-encre-600" />
    </Link>
  );
}

export function MenuGroup({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      {title && <h2 className="text-libelle-s text-encre-600">{title}</h2>}
      <div className="flex flex-col divide-y divide-bordure rounded-[20px] bg-white">{children}</div>
    </section>
  );
}

export function StatTile({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center rounded-[18px] bg-white px-2 py-3">
      <span className="font-affiche text-affiche-m text-encre-900">{value}</span>
      <span className="text-corps-s text-encre-600">{label}</span>
    </div>
  );
}
