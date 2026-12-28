import type { Metadata } from "next";
import { HistoryBack } from "@/components/game/history-back";
import { RarityDots } from "@/components/game/card";
import type { Rarity } from "@/generated/prisma/enums";
import { BOOSTERS, GAME, RARITIES } from "@/lib/game/config";

export const metadata: Metadata = { title: "Règles et probabilités" };

/** Règles du jeu, probabilités affichées et conditions d'utilisation. */
export default function ReglesPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-5 bg-papier pb-10 md:max-w-[720px] md:pt-4">
      <header className="flex items-center gap-2 px-5 py-2">
        <HistoryBack />
        <h1 className="min-w-0 flex-1 truncate text-center text-titre-s text-encre-900">Règles et probabilités</h1>
        <span className="size-11 shrink-0" />
      </header>
      <section className="flex flex-col gap-2 px-6">
        <h2 className="text-titre-s text-encre-900">Les boosters</h2>
        <p className="text-corps-m text-encre-600">
          Un lot de {GAME.boostersPerGrant} boosters gratuits toutes les 2 heures, jusqu’à {GAME.maxStoredBoosters} en stock. Chaque booster contient{" "}
          {GAME.cardsPerBooster} personnalités différentes. Aucun achat en argent réel n’est possible.
        </p>
      </section>
      <section className="flex flex-col gap-2 px-6">
        <h2 className="text-titre-s text-encre-900">Contenu selon le type</h2>
        <p className="text-corps-m text-encre-600">Tu choisis le type au moment d’ouvrir, sans supplément.</p>
        <dl className="flex flex-col divide-y divide-bordure rounded-[20px] bg-white px-4">
          {Object.values(BOOSTERS).map((b) => (
            <div key={b.label} className="flex items-baseline gap-3 py-3">
              <dt className="w-[116px] shrink-0 text-libelle-m text-encre-900">
                {b.icon} {b.label}
              </dt>
              <dd className="text-corps-m text-encre-600">{b.contents}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="flex flex-col gap-2 px-6">
        <h2 className="text-titre-s text-encre-900">Probabilités par carte</h2>
        <p className="text-corps-m text-encre-600">
          Plus une personnalité est connue, plus sa carte est rare. Quand une série n’a aucune carte de la rareté
          tirée, la carte est de la rareté inférieure la plus proche, ou supérieure s’il n’y en a pas en dessous.
        </p>
        <dl className="flex flex-col divide-y divide-bordure rounded-[20px] bg-white px-4">
          {(Object.keys(RARITIES) as Rarity[]).map((r) => (
            <div key={r} className="flex items-center justify-between gap-3 py-3">
              <dt className="flex items-center gap-2.5 text-libelle-m text-encre-900">
                <span className="rounded-full bg-encre-900 px-2 py-1.5">
                  <RarityDots rarity={r} height={6} />
                </span>
                {RARITIES[r].label}
              </dt>
              <dd className="flex flex-col items-end">
                <span className="text-libelle-m text-encre-900">{Math.round(RARITIES[r].probability * 100)} %</span>
                <span className="text-corps-s text-encre-600">vente rapide {RARITIES[r].quickSellPrice} jetons</span>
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
          sont rédigés d’après Wikipédia (CC BY-SA), l’Assemblée nationale et le Répertoire national des élus (Licence Ouverte), et les photos proviennent de Wikimedia Commons, sous les licences
          indiquées sur chaque fiche. Ton adresse e-mail sert uniquement à ta connexion ; tu peux demander la
          suppression de ton compte à tout moment.
        </p>
      </section>
    </main>
  );
}
