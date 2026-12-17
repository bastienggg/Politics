import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { BoosterEnvelope } from "@/components/game/booster";
import { button } from "@/components/game/chrome";
import { requireOnboardedUser } from "@/lib/session";
import { cn } from "@/lib/utils";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Comment jouer" };

const STEPS = [
  { title: "Dépouille des boosters", text: "5 nouveaux boosters toutes les 2 heures, 5 cartes dans chaque enveloppe." },
  { title: "Remplis l’hémicycle", text: "141 personnalités à réunir : la France de la Révolution à aujourd’hui, et les grandes figures d’Espagne, d’Italie, d’Allemagne et des États-Unis." },
  { title: "Achète et vends", text: "Échange tes doublons contre des jetons sur le marché." },
];

/** 07 Comment jouer. */
export default async function ReglesPage() {
  const user = await requireOnboardedUser();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-papier md:max-w-[640px]">
      <div className="flex flex-1 flex-col gap-5 px-6 pt-8 pb-6">
        <div className="flex justify-center">
          <BoosterEnvelope open width={180} />
        </div>
        <h1 className="text-titre-l text-encre-900">Bienvenue, {user.username}</h1>
        <ol className="flex flex-col gap-5">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-kraft-300 font-affiche text-affiche-s text-encre-900">
                {i + 1}
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-libelle-l text-encre-900">{step.title}</span>
                <span className="text-corps-m text-encre-600">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div className="px-6 pt-3" style={{ paddingBottom: "max(34px, env(safe-area-inset-bottom))" }}>
        <Link href="/boosters" className={cn(button.base, button.primary, button.l)}>
          <Mail className="size-[22px]" />
          Ouvrir mon premier booster
        </Link>
      </div>
    </main>
  );
}
