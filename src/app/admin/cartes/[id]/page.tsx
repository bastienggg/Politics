import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { idSchema } from "@/lib/admin/schemas";
import { PersonalityForm } from "@/components/admin/personality-form";

export const metadata: Metadata = { title: "Modifier une carte" };
export const instant = false;

export default async function EditCard({ params, searchParams }: PageProps<"/admin/cartes/[id]">) {
  await requireAdmin();
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();

  const personality = await db.personality.findUnique({
    where: { id: id.data },
    include: { career: { orderBy: { position: "asc" } }, _count: { select: { owners: true, listings: true } } },
  });
  if (!personality) notFound();
  const created = (await searchParams).cree === "1";

  return (
    <>
      <Link href="/admin/cartes" className="text-libelle-s text-tampon-500">← Cartes</Link>
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-titre-l">{personality.name}</h1>
        <span className="text-corps-s text-encre-600">
          {personality._count.owners} joueur(s) · {personality._count.listings} annonce(s)
        </span>
      </div>
      <PersonalityForm personality={personality} created={created} />
    </>
  );
}
