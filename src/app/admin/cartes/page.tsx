import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { cardFiltersSchema } from "@/lib/admin/schemas";
import { ERAS, SIDES } from "@/lib/game/config";
import { Panel, inputClass } from "@/components/admin/ui";
import { eraOptions, rarityOptions, sideDot, sideOptions } from "@/components/admin/labels";
import { RaritySelect } from "@/components/admin/rarity-select";

export const metadata: Metadata = { title: "Cartes" };
export const instant = false;

export default async function AdminCards({ searchParams }: PageProps<"/admin/cartes">) {
  await requireAdmin();
  const sp = await searchParams;
  const filters = cardFiltersSchema.parse({
    q: typeof sp.q === "string" ? sp.q : undefined,
    side: sp.side,
    rarity: sp.rarity,
    era: sp.era,
  });

  const where: Prisma.PersonalityWhereInput = {
    ...(filters.q && {
      OR: [
        { name: { contains: filters.q, mode: "insensitive" } },
        { party: { contains: filters.q, mode: "insensitive" } },
      ],
    }),
    ...(filters.side && { side: filters.side }),
    ...(filters.rarity && { rarity: filters.rarity }),
    ...(filters.era && { era: filters.era }),
  };

  const cards = await db.personality.findMany({
    where,
    orderBy: [{ side: "asc" }, { seatOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { owners: true } } },
    take: 500,
  });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-titre-l">Cartes ({cards.length})</h1>
        <Link
          href="/admin/cartes/nouvelle"
          className="flex h-10 items-center rounded-carte bg-tampon-500 px-4 text-libelle-m text-white hover:bg-tampon-700"
        >
          Nouvelle carte
        </Link>
      </div>

      <Panel>
        <form className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
          <input name="q" defaultValue={filters.q} placeholder="Nom ou parti" maxLength={80} className={inputClass} />
          <select name="side" defaultValue={filters.side ?? ""} className={inputClass} aria-label="Bord">
            <option value="">Tous les bords</option>
            {sideOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select name="rarity" defaultValue={filters.rarity ?? ""} className={inputClass} aria-label="Rareté">
            <option value="">Toutes les raretés</option>
            {rarityOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select name="era" defaultValue={filters.era ?? ""} className={inputClass} aria-label="Époque">
            <option value="">Toutes les époques</option>
            {eraOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button className="h-10 rounded-carte bg-encre-900 px-4 text-libelle-m text-white">Filtrer</button>
        </form>
      </Panel>

      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[720px] text-left">
          <thead className="border-b border-bordure text-libelle-s text-encre-600">
            <tr>
              <th className="p-4">Personnalité</th>
              <th className="p-4">Bord</th>
              <th className="p-4">Époque</th>
              <th className="p-4">Rareté</th>
              <th className="p-4 text-right">Joueurs</th>
            </tr>
          </thead>
          <tbody>
            {cards.map((c) => (
              <tr key={c.id} className="border-b border-bordure/60 last:border-0">
                <td className="p-4">
                  <Link href={`/admin/cartes/${c.id}`} className="text-libelle-m hover:text-tampon-500">
                    {c.name}
                  </Link>
                  {c.party && <span className="ml-2 text-corps-s text-encre-400">{c.party}</span>}
                </td>
                <td className="p-4">
                  <span className="flex items-center gap-2 text-corps-s">
                    <span className={`size-2.5 rounded-full ${sideDot[c.side]}`} />
                    {SIDES[c.side].label}
                  </span>
                </td>
                <td className="p-4 text-corps-s">{ERAS[c.era].label}</td>
                <td className="p-4">
                  <RaritySelect id={c.id} value={c.rarity} />
                </td>
                <td className="p-4 text-right text-corps-s">{c._count.owners}</td>
              </tr>
            ))}
            {cards.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-corps-m text-encre-600">
                  Aucune carte. Crée la première avec « Nouvelle carte ».
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
