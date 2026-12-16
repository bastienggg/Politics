import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { PersonalityForm } from "@/components/admin/personality-form";

export const metadata: Metadata = { title: "Nouvelle carte" };
export const instant = false;

export default async function NewCard() {
  await requireAdmin();
  return (
    <>
      <Link href="/admin/cartes" className="text-libelle-s text-tampon-500">← Cartes</Link>
      <h1 className="text-titre-l">Nouvelle carte</h1>
      <PersonalityForm />
    </>
  );
}
