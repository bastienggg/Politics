import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { userFiltersSchema } from "@/lib/admin/schemas";
import { Panel, inputClass } from "@/components/admin/ui";
import { fmt, fmtDate } from "@/components/admin/labels";

export const metadata: Metadata = { title: "Utilisateurs" };
export const instant = false;

const PAGE_SIZE = 50;

export default async function AdminUsers({ searchParams }: PageProps<"/admin/utilisateurs">) {
  await requireAdmin();
  const sp = await searchParams;
  const { q, page } = userFiltersSchema.parse({ q: typeof sp.q === "string" ? sp.q : undefined, page: sp.page });

  const where: Prisma.UserWhereInput = q
    ? {
        OR: [
          { email: { contains: q, mode: "insensitive" } },
          { username: { contains: q, mode: "insensitive" } },
          { name: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const [total, users] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        banned: true,
        tokens: true,
        emailVerified: true,
        createdAt: true,
        _count: { select: { cards: true } },
      },
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (p: number) => `/admin/utilisateurs?${new URLSearchParams({ ...(q && { q }), page: String(p) })}`;

  return (
    <>
      <h1 className="text-titre-l">Utilisateurs ({fmt.format(total)})</h1>

      <Panel>
        <form className="flex gap-3">
          <input name="q" defaultValue={q} placeholder="E-mail, pseudo ou nom" maxLength={80} className={inputClass} />
          <button className="h-10 rounded-carte bg-encre-900 px-4 text-libelle-m text-white">Rechercher</button>
        </form>
      </Panel>

      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[760px] text-left">
          <thead className="border-b border-bordure text-libelle-s text-encre-600">
            <tr>
              <th className="p-4">Compte</th>
              <th className="p-4">Statut</th>
              <th className="p-4 text-right">Jetons</th>
              <th className="p-4 text-right">Cartes</th>
              <th className="p-4">Inscription</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-bordure/60 last:border-0">
                <td className="p-4">
                  <Link href={`/admin/utilisateurs/${u.id}`} className="flex flex-col hover:text-tampon-500">
                    <span className="text-libelle-m">{u.username ?? u.name}</span>
                    <span className="text-corps-s text-encre-600">{u.email}</span>
                  </Link>
                </td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-1.5 text-libelle-xs">
                    {u.role === "admin" && <span className="rounded-full bg-tampon-500 px-2 py-0.5 text-white">Admin</span>}
                    {u.banned && <span className="rounded-full bg-erreur px-2 py-0.5 text-white">Suspendu</span>}
                    {!u.emailVerified && <span className="rounded-full bg-creux px-2 py-0.5">Non vérifié</span>}
                  </div>
                </td>
                <td className="p-4 text-right text-corps-s">{fmt.format(u.tokens)}</td>
                <td className="p-4 text-right text-corps-s">{u._count.cards}</td>
                <td className="p-4 text-corps-s">{fmtDate.format(u.createdAt)}</td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-encre-600">Aucun utilisateur.</td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>

      {pages > 1 && (
        <nav className="flex items-center gap-4 text-libelle-m">
          {page > 1 && <Link href={href(page - 1)} className="text-tampon-500">← Précédent</Link>}
          <span className="text-encre-600">Page {page} / {pages}</span>
          {page < pages && <Link href={href(page + 1)} className="text-tampon-500">Suivant →</Link>}
        </nav>
      )}
    </>
  );
}
