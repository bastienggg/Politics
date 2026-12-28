import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, RarityBadge, SideBadge } from "@/components/game/card";
import { button, BackHeader } from "@/components/game/chrome";
import { WishButton } from "@/components/game/wish-button";
import { db } from "@/lib/db";
import { getCatalogue, getOwned } from "@/lib/game/cards";
import { COUNTRIES, ERAS, RARITIES, SETS } from "@/lib/game/config";
import { getPlayer } from "@/lib/game/player";
import { getWishlist } from "@/lib/game/wishlist";
import { cn } from "@/lib/utils";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

const findCard = async (slug: string) =>
  (await getCatalogue()).find((c) => c.slug === slug);

export async function generateMetadata({
  params,
}: PageProps<"/collection/[slug]">): Promise<Metadata> {
  const card = await findCard((await params).slug);
  if (!card) return { title: "Carte" };
  // Pas de nom dans l'onglet tant que la carte n'est pas obtenue.
  const user = await getPlayer();
  const owned = (await getOwned(user.id)).has(card.id);
  return {
    title: owned ? card.name : `N° ${String(card.number).padStart(3, "0")}`,
  };
}

const dateFr = (d: Date) =>
  d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Paris",
  });

/** 18 Fiche carte, 19 Biographie, 20 Carte manquante. */
export default async function CardSheetPage({
  params,
  searchParams,
}: PageProps<"/collection/[slug]">) {
  const { slug } = await params;
  const tab =
    (await searchParams).onglet === "biographie" ? "biographie" : "carte";
  const user = await getPlayer();
  const card = await findCard(slug);
  if (!card) notFound();
  const owned = (await getOwned(user.id)).get(card.id);
  const rarity = RARITIES[card.rarity];
  const back =
    card.set === "FIGURES"
      ? "/collection"
      : `/collection?serie=${SETS[card.set].slug}`;

  if (!owned) {
    const wished = (await getWishlist(user.id)).includes(card.id);
    return (
      <>
        <BackHeader
          title={`N° ${String(card.number).padStart(3, "0")}`}
          href={back}
        />
        <div className="flex flex-col items-center gap-5 px-6 pt-3 lg:mx-auto lg:w-full lg:max-w-[420px]">
          <div className="flex h-[430px] w-[300px] flex-col items-center justify-center gap-2 rounded-[18px] border-2 border-dashed border-encre-400 bg-creux px-8 text-center text-encre-600">
            <span className="font-affiche text-affiche-l text-encre-900">
              ?
            </span>
            <span className="text-titre-s text-encre-900">
              Pas encore dans ta collection
            </span>
            <span className="text-corps-m">
              Carte {rarity.label.toLowerCase()} :{" "}
              {Math.round(rarity.probability * 100)} % des cartes tirées sont de
              cette rareté.
            </span>
          </div>
          <Link
            href="/boosters"
            className={cn(button.base, button.primary, button.l)}
          >
            Ouvrir un booster
          </Link>
          <div className="-mt-2 w-full">
            <WishButton id={card.id} name={`N° ${card.number}`} wished={wished} />
          </div>
          <Link
            href={`/marche?q=${encodeURIComponent(card.shortName)}`}
            className="-mt-2 py-2 text-libelle-l text-tampon-500"
          >
            Chercher au marché
          </Link>
        </div>
      </>
    );
  }

  const details = await db.personality.findUniqueOrThrow({
    where: { id: card.id },
    select: {
      biography: true,
      wikipediaUrl: true,
      imageCredit: true,
      imageLicense: true,
      career: {
        orderBy: { position: "asc" },
        select: { period: true, title: true },
      },
    },
  });

  return (
    <>
      <BackHeader title={card.name} href={back} />
      <div className="flex flex-col gap-5 px-6 pt-2 lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-x-12">
        {/* Sur ordinateur, carte et biographie côte à côte : pas d'onglets. */}
        <nav
          className="flex rounded-[14px] bg-creux p-1 lg:hidden"
          aria-label="Onglets de la fiche"
        >
          {(["carte", "biographie"] as const).map((t) => (
            <Link
              key={t}
              href={
                t === "carte"
                  ? `/collection/${slug}`
                  : `/collection/${slug}?onglet=biographie`
              }
              replace
              scroll={false}
              aria-current={tab === t ? "page" : undefined}
              className={cn(
                "flex h-[38px] flex-1 items-center justify-center rounded-[10px] text-libelle-m",
                tab === t
                  ? "bg-white text-encre-900 shadow-sm"
                  : "text-encre-600",
              )}
            >
              {t === "carte" ? "Carte" : "Biographie"}
            </Link>
          ))}
        </nav>

        <div
          className={cn(
            "flex flex-col gap-5 lg:sticky lg:top-6 lg:flex",
            tab !== "carte" && "hidden",
          )}
        >
          <div className="flex justify-center">
            <Card card={card} priority />
          </div>
          <dl className="flex flex-col divide-y divide-bordure rounded-[20px] bg-white px-4">
            <Row label="Exemplaires" value={String(owned.quantity)} />
            <Row
              label="Vente rapide"
              value={`${rarity.quickSellPrice} jetons`}
            />
            <Row label="Obtenue le" value={dateFr(owned.firstObtainedAt)} />
          </dl>
          <div className="flex flex-col items-center gap-1">
            <Link
              href={`/marche/vendre/${card.slug}`}
              className={cn(button.base, button.primary, button.l)}
            >
              Vendre au marché
            </Link>
            {owned.quantity > 1 && (
              <Link
                href="/collection/doublons"
                className="py-2 text-libelle-l text-tampon-500"
              >
                Vente rapide des doublons
              </Link>
            )}
          </div>
        </div>
        <div
          className={cn(
            "flex flex-col gap-5 lg:flex lg:pt-2",
            tab !== "biographie" && "hidden",
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            <SideBadge side={card.side} />
            <RarityBadge rarity={card.rarity} label={rarity.label} />
            <span className="text-libelle-xs text-encre-600">
              {card.country === "FRANCE"
                ? ERAS[card.era].label
                : `${COUNTRIES[card.country].flag} ${COUNTRIES[card.country].label}`}
            </span>
            {card.party && (
              <span className="text-libelle-xs text-encre-600">
                · {card.party}
              </span>
            )}
          </div>
          {details.biography && (
            <p className="text-corps-l whitespace-pre-line text-encre-900">
              {details.biography}
            </p>
          )}
          {details.career.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-titre-s text-encre-900">Parcours</h2>
              <ol>
                {details.career.map((step, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex flex-col items-center pt-1.5">
                      <span className="size-3 rounded-full bg-tampon-500" />
                      {i < details.career.length - 1 && (
                        <span className="w-0.5 flex-1 bg-bordure" />
                      )}
                    </span>
                    <span className="flex flex-col pb-4">
                      <span className="font-affiche text-affiche-s text-encre-600">
                        {step.period}
                      </span>
                      <span className="text-corps-m text-encre-900">
                        {step.title}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <section className="flex flex-col gap-2 rounded-[14px] bg-white p-4 text-corps-s text-encre-600">
            <p>
              {card.set === "FIGURES"
                ? "Résumé rédigé d’après Wikipédia (CC BY-SA)."
                : card.set === "DEPUTES"
                  ? "Données de l’Assemblée nationale (Licence Ouverte) et de Wikidata."
                  : "Répertoire national des élus, ministère de l’Intérieur (Licence Ouverte), et Wikidata."}
            </p>
            {details.imageCredit && (
              <p>
                Photo : {details.imageCredit}
                {details.imageLicense ? `, ${details.imageLicense}` : ""},
                Wikimedia Commons.
              </p>
            )}
            <div className="flex gap-5 pt-1">
              {details.wikipediaUrl && (
                <a
                  href={details.wikipediaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="-my-3 py-3 text-libelle-m text-tampon-500"
                >
                  Lire l’article
                </a>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-3.5">
      <dt className="text-corps-m text-encre-600">{label}</dt>
      <dd className="text-libelle-m text-encre-900">{value}</dd>
    </div>
  );
}
