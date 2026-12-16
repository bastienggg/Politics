import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { idSchema } from "@/lib/admin/schemas";
import { Panel } from "@/components/admin/ui";
import { UserActions } from "@/components/admin/user-actions";
import { fmt, fmtDate } from "@/components/admin/labels";

export const metadata: Metadata = { title: "Utilisateur" };
export const instant = false;

export default async function AdminUser({ params }: PageProps<"/admin/utilisateurs/[id]">) {
  const admin = await requireAdmin();
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();

  const user = await db.user.findUnique({
    where: { id: id.data },
    include: {
      transactions: { orderBy: { createdAt: "desc" }, take: 20 },
      accounts: { select: { providerId: true } },
      _count: { select: { cards: true, boosters: true, listings: true } },
    },
  });
  if (!user) notFound();

  const [copies, openedBoosters] = await Promise.all([
    db.userCard.aggregate({ where: { userId: user.id }, _sum: { quantity: true } }),
    db.booster.count({ where: { userId: user.id, openedAt: { not: null } } }),
  ]);

  const facts = [
    ["E-mail", `${user.email}${user.emailVerified ? "" : " (non vérifié)"}`],
    ["Pseudo", user.username ?? "—"],
    ["Connexion", user.accounts.map((a) => (a.providerId === "credential" ? "e-mail" : a.providerId)).join(", ") || "—"],
    ["Inscription", fmtDate.format(user.createdAt)],
    ["Jetons", fmt.format(user.tokens)],
    ["Personnalités", `${user._count.cards} (${copies._sum.quantity ?? 0} exemplaires)`],
    ["Boosters", `${openedBoosters} ouverts sur ${user._count.boosters}`],
    ["Annonces", String(user._count.listings)],
  ];

  return (
    <>
      <Link href="/admin/utilisateurs" className="text-libelle-s text-tampon-500">← Utilisateurs</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-titre-l">{user.username ?? user.name}</h1>
        {user.role === "admin" && <span className="rounded-full bg-tampon-500 px-3 py-1 text-libelle-xs text-white">Admin</span>}
        {user.banned && (
          <span className="rounded-full bg-erreur px-3 py-1 text-libelle-xs text-white">
            Suspendu{user.banExpires ? ` jusqu’au ${fmtDate.format(user.banExpires)}` : ""}
          </span>
        )}
      </div>
      {user.banned && user.banReason && <p className="text-corps-m text-erreur">Motif : {user.banReason}</p>}

      <Panel>
        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {facts.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-bordure/60 pb-2">
              <dt className="text-libelle-s text-encre-600">{k}</dt>
              <dd className="text-corps-m">{v}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <UserActions userId={user.id} isSelf={user.id === admin.id} role={user.role ?? "user"} banned={!!user.banned} />

      <Panel>
        <h2 className="text-titre-s">Derniers mouvements de jetons</h2>
        <ul className="flex flex-col">
          {user.transactions.map((t) => (
            <li key={t.id} className="flex justify-between gap-4 border-b border-bordure/60 py-2 last:border-0">
              <span className="flex flex-col">
                <span className="text-corps-m">{t.label}</span>
                <span className="text-corps-s text-encre-400">{fmtDate.format(t.createdAt)}</span>
              </span>
              <span className={t.amount >= 0 ? "text-libelle-m text-bord-ecologie" : "text-libelle-m text-erreur"}>
                {t.amount >= 0 ? "+" : "−"}
                {fmt.format(Math.abs(t.amount))}
              </span>
            </li>
          ))}
          {user.transactions.length === 0 && <li className="text-corps-s text-encre-600">Aucun mouvement.</li>}
        </ul>
      </Panel>
    </>
  );
}
