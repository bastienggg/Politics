import type { Metadata } from "next";
import { BackHeader } from "@/components/game/chrome";
import { RarityDots } from "@/components/game/card";
import type { Rarity } from "@/generated/prisma/enums";
import { GAME, RARITIES } from "@/lib/game/config";

export const metadata: Metadata = { title: "Règles et probabilités" };

/** Règles du jeu, probabilités affichées et conditions d'utilisation. */
export default function ReglesPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-5 bg-papier pb-10">
      <BackHeader title="Règles et probabilités" href="/" />
      <section className="flex flex-col gap-2 px-6">
        <h2 className="text-titre-s text-encre-900">Les boosters</h2>
        <p className="text-corps-m text-encre-600">
          Un booster gratuit toutes les 3 heures, jusqu’à {GAME.maxStoredBoosters} en stock. Chaque booster contient{" "}
          {GAME.cardsPerBooster} personnalités différentes. Aucun achat en argent réel n’est possible.
        </p>
      </section>
      <section className="flex flex-col gap-2 px-6">
        <h2 className="text-titre-s text-encre-900">Probabilités par carte</h2>
        <dl className="flex flex-col divide-y divide-bordure rounded-[20px] bg-white px-4">
          {(Object.keys(RARITIES) as Rarity[]).map((r) => (
            <div key={r} className="flex items-center justify-between py-3">
              <dt className="flex items-center gap-2.5 text-libelle-m text-encre-900">
                <span className="rounded-full bg-encre-900 px-2 py-1.5">
                  <RarityDots rarity={r} height={6} />
                </span>
                {RARITIES[r].label}
              </dt>
              <dd className="text-corps-m text-encre-600">
                {Math.round(RARITIES[r].probability * 100)} % · vente rapide {RARITIES[r].quickSellPrice} jetons
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="flex flex-col gap-2 px-6">
        <h2 className="text-titre-s text-encre-900">Connexion quotidienne</h2>
        <p className="text-corps-m text-encre-600">
          Chaque jour de connexion rapporte des jetons : {GAME.dailyLoginRewards.join(", ")} du 1er au 7e jour d’affilée,
          puis {GAME.dailyLoginRewards.at(-1)} chaque jour. Un jour manqué remet la série à zéro.
        </p>
      </section>
      <section className="flex flex-col gap-2 px-6">
        <h2 className="text-titre-s text-encre-900">Conditions d’utilisation</h2>
        <p className="text-corps-m text-encre-600">
          Le jeu est réservé aux personnes de 15 ans ou plus. Les jetons n’ont aucune valeur monétaire. Les résumés
          sont rédigés d’après Wikipédia (CC BY-SA) et les photos proviennent de Wikimedia Commons, sous les licences
          indiquées sur chaque fiche. Ton adresse e-mail sert uniquement à ta connexion ; tu peux demander la
          suppression de ton compte à tout moment.
        </p>
      </section>
    </main>
  );
}
