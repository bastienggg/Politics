import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { GAME, RARITIES } from "@/lib/game/config";
import { Panel } from "@/components/admin/ui";
import { fmt, rarityBadge, sideDot, sideOptions } from "@/components/admin/labels";

export const instant = false;

export default async function AdminHome() {
  await requireAdmin();

  const [users, bannedUsers, cards, byRarity, bySide, tokens, boostersOpened, activeListings] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { banned: true } }),
    db.personality.count(),
    db.personality.groupBy({ by: ["rarity"], _count: true }),
    db.personality.groupBy({ by: ["side"], _count: true }),
    db.user.aggregate({ _sum: { tokens: true } }),
    db.booster.count({ where: { openedAt: { not: null } } }),
    db.listing.count({ where: { status: "ACTIVE" } }),
  ]);

  const stats = [
    { label: "Joueurs", value: users, hint: bannedUsers ? `${bannedUsers} suspendu(s)` : undefined },
    { label: "Cartes au catalogue", value: cards, hint: `objectif ${GAME.totalPersonalities}` },
    { label: "Jetons en circulation", value: tokens._sum.tokens ?? 0 },
    { label: "Boosters ouverts", value: boostersOpened },
    { label: "Annonces actives", value: activeListings },
  ];

  return (
    <>
      <h1 className="text-titre-l">Tableau de bord</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {stats.map((s) => (
          <Panel key={s.label} className="gap-1 p-5">
            <span className="text-libelle-s text-encre-600">{s.label}</span>
            <span className="font-affiche text-affiche-l">{fmt.format(s.value)}</span>
            {s.hint && <span className="text-corps-s text-encre-400">{s.hint}</span>}
          </Panel>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="text-titre-s">Répartition par rareté</h2>
          <p className="text-corps-s text-encre-600">
            Les probabilités de tirage s’appliquent par carte d’un booster : la rareté d’une personnalité décide de sa
            fréquence. Change-la depuis la liste des cartes.
          </p>
          <ul className="flex flex-col gap-2">
            {Object.entries(RARITIES).map(([key, r]) => {
              const count = byRarity.find((b) => b.rarity === key)?._count ?? 0;
              return (
                <li key={key} className="flex items-center justify-between gap-3">
                  <span className={`rounded-full px-3 py-1 text-libelle-xs ${rarityBadge[key as keyof typeof rarityBadge]}`}>
                    {r.label} · {Math.round(r.probability * 100)} %
                  </span>
                  <Link href={`/admin/cartes?rarity=${key}`} className="text-libelle-m text-tampon-500">
                    {count} carte{count > 1 ? "s" : ""}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel>
          <h2 className="text-titre-s">Répartition par bord</h2>
          <ul className="flex flex-col gap-2">
            {sideOptions.map((s) => {
              const count = bySide.find((b) => b.side === s.value)?._count ?? 0;
              return (
                <li key={s.value} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-libelle-m">
                    <span className={`size-3 rounded-full ${sideDot[s.value]}`} />
                    {s.label}
                  </span>
                  <Link href={`/admin/cartes?side=${s.value}`} className="text-libelle-m text-tampon-500">
                    {count}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </>
  );
}
