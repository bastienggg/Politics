import { Suspense } from "react";
import Link from "next/link";
import { getSession } from "@/lib/session";
import { RARITIES, SIDES } from "@/lib/game/config";

const sideColor: Record<string, string> = {
  EXTREME_GAUCHE: "bg-bord-extreme-gauche",
  GAUCHE: "bg-bord-gauche",
  ECOLOGIE: "bg-bord-ecologie",
  CENTRE: "bg-bord-centre",
  DROITE: "bg-bord-droite",
  EXTREME_DROITE: "bg-bord-extreme-droite",
  HORS_CLIVAGE: "bg-bord-hors-clivage",
};

const rarityColor: Record<string, string> = {
  COMMUNE: "bg-rarete-commune",
  RARE: "bg-rarete-rare",
  EPIQUE: "bg-rarete-epique",
  LEGENDAIRE: "bg-rarete-legendaire",
};

async function SessionStatus() {
  const session = await getSession();
  return <>{session ? `Connecté·e : ${session.user.email}` : "Aucune session."}</>;
}

/** Accueil provisoire : l'écran « 01 Bienvenue » arrive avec le MVP. */
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-[390px] flex-1 flex-col gap-8 px-6 py-12">
      <header className="flex flex-col gap-3">
        <h1 className="font-affiche text-affiche-xl uppercase text-encre-900">Politics</h1>
        <p className="text-corps-l text-encre-600">
          Les figures politiques françaises, à collectionner. Un booster gratuit toutes les 3 heures.
        </p>
      </header>

      <section className="flex flex-col gap-3 rounded-panneau bg-white p-5">
        <h2 className="text-titre-s">Bords politiques</h2>
        <ul className="flex flex-wrap gap-2">
          {Object.entries(SIDES).map(([key, { label }]) => (
            <li key={key} className="flex items-center gap-2 rounded-full bg-papier px-3 py-1 text-libelle-s">
              <span className={`size-3 rounded-full ${sideColor[key]}`} />
              {label}
            </li>
          ))}
        </ul>
        <h2 className="mt-2 text-titre-s">Raretés</h2>
        <ul className="flex flex-wrap gap-2">
          {Object.entries(RARITIES).map(([key, r]) => (
            <li key={key} className="flex items-center gap-2 rounded-full bg-papier px-3 py-1 text-libelle-s">
              <span className={`size-3 rounded-full ${rarityColor[key]}`} />
              {r.label} · {Math.round(r.probability * 100)} %
            </li>
          ))}
        </ul>
      </section>

      <p className="text-corps-s text-encre-400">
        <Suspense fallback="…">
          <SessionStatus />
        </Suspense>
      </p>

      <Link
        href="/api/auth/ok"
        className="rounded-carte bg-tampon-500 px-5 py-4 text-center text-libelle-l text-white"
      >
        Vérifier l’API d’authentification
      </Link>
    </main>
  );
}
