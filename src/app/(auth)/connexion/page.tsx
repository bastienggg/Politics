import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/forms/login-form";

export const metadata: Metadata = { title: "Se connecter" };

export default function ConnexionPage() {
  return (
    <main className="flex flex-1 items-stretch bg-papier lg:p-6">
      <section className="hidden flex-1 flex-col justify-end gap-3 rounded-panneau bg-encre-900 p-12 lg:flex">
        <h1 className="max-w-md font-affiche text-affiche-l text-white">
          Les figures politiques françaises, à collectionner
        </h1>
        <p className="text-corps-m text-kraft-500">Un booster gratuit toutes les 3 heures.</p>
      </section>
      <section className="mx-auto flex w-full max-w-[390px] flex-col justify-center gap-6 px-6 py-12 lg:mx-24">
        <p className="font-affiche text-affiche-s text-encre-900">Politics</p>
        <h2 className="text-titre-l">Se connecter</h2>
        <Suspense>
          <LoginForm />
        </Suspense>
      </section>
    </main>
  );
}
