/* eslint-disable @next/next/no-img-element -- illustration vectorielle du Figma */
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/game/card";
import { button, Logo } from "@/components/game/chrome";
import { getCatalogue } from "@/lib/game/cards";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

// Lit la session pour renvoyer les joueurs connectés vers leurs boosters.
export const instant = false;

/** 01 Bienvenue. */
export default async function Home() {
  const session = await getSession();
  if (session?.user.emailVerified)
    redirect(session.user.onboardedAt ? "/boosters" : "/bienvenue/profil");

  const catalogue = await getCatalogue();
  const pick = (slug: string) => catalogue.find((c) => c.slug === slug);
  const [left, right, front] = [
    pick("simone-veil"),
    pick("jean-jaures"),
    pick("charles-de-gaulle"),
  ];

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-scene md:max-w-none lg:flex-row-reverse lg:items-center lg:justify-center lg:gap-32 lg:px-16">
      <div className="relative mx-auto h-[470px] w-full max-w-[430px] shrink-0 lg:mx-0 lg:scale-110">
        <img
          src="/ui/hemicycle-bienvenue.svg"
          alt=""
          className="absolute top-[26px] left-1/2 h-[320px] w-[620px] max-w-none -translate-x-1/2"
        />
        <div className="absolute top-[8px] left-1/2 -translate-x-1/2">
          <Logo tone="blanc" />
        </div>
        <div className="absolute top-[68px] left-1/2 h-[330px] w-[390px] -translate-x-1/2">
          {left && (
            <Card
              card={left}
              width={186}
              priority
              className="absolute top-[30px] left-[30px] -rotate-10"
            />
          )}
          {right && (
            <Card
              card={right}
              width={186}
              priority
              className="absolute top-[20px] left-[180px] rotate-10"
            />
          )}
          {front && (
            <Card
              card={front}
              width={222}
              priority
              className="absolute top-0 left-[84px]"
            />
          )}
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-[430px] flex-1 flex-col lg:mx-0 lg:max-w-[460px] lg:flex-none relative z-10">
        <div className="flex flex-1 flex-col justify-end gap-3.5 px-6 pt-3 pb-6 lg:flex-none lg:gap-5 lg:px-0">
          <h1 className="font-affiche text-affiche-l text-white lg:text-affiche-xl">
            Les figures politiques françaises, à collectionner
          </h1>
          <p className="text-corps-l text-kraft-300">
            5 boosters gratuits toutes les 2 heures. De Jean Jaurès à Simone
            Veil, complète l’hémicycle.
          </p>
        </div>
        <div
          className="flex flex-col items-center gap-2.5 px-6 pt-3 lg:items-start lg:px-0"
          style={{ paddingBottom: "max(34px, env(safe-area-inset-bottom))" }}
        >
          <Link
            href="/inscription"
            className={cn(button.base, button.kraft, button.l)}
          >
            Créer un compte
          </Link>
          <Link href="/connexion" className="py-2 text-libelle-l text-white">
            J’ai déjà un compte
          </Link>
        </div>
      </div>
    </main>
  );
}
