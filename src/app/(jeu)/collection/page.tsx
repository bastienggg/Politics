import type { Metadata } from "next";
import Link from "next/link";
import { Heart, Mail } from "lucide-react";
import { CardMini, CardMissing } from "@/components/game/card-mini";
import {
  button,
  TabHeader,
  cardGrid,
  cardHover,
} from "@/components/game/chrome";
import { CollectionFilters } from "@/components/game/collection-filters";
import { Hemicycle } from "@/components/game/hemicycle";
import type {
  CardSet,
  Country,
  Era,
  PoliticalSide,
  Rarity,
} from "@/generated/prisma/enums";
import { getCatalogue, getOwned } from "@/lib/game/cards";
import { COUNTRIES, ERAS, RARITIES, SETS, SIDES } from "@/lib/game/config";
import { type Filters, filtersToQuery, matches } from "@/lib/game/filters";
import { getPlayer } from "@/lib/game/player";
import { getWishlist } from "@/lib/game/wishlist";
import { cn } from "@/lib/utils";

// Données propres au joueur : rendu à chaque requête.
export const instant = false;

export const metadata: Metadata = { title: "Collection" };

const pick = <T extends string>(
  value: string | string[] | undefined,
  allowed: Record<T, unknown>,
): T[] =>
  (Array.isArray(value) ? value : value ? value.split(",") : []).filter(
    (v): v is T => v in allowed,
  );

/** 16 Collection, 17 filtres, 21 collection vide. */
export default async function CollectionPage({
  searchParams,
}: PageProps<"/collection">) {
  const user = await getPlayer();
  const sp = await searchParams;
  const [all, ownedAll, wishlist] = await Promise.all([
    getCatalogue(),
    getOwned(user.id),
    getWishlist(user.id),
  ]);
  const serie =
    (Object.keys(SETS) as CardSet[]).find((s) => SETS[s].slug === sp.serie) ??
    "FIGURES";
  const catalogue = all.filter((c) => c.set === serie);
  const owned = new Map(
    catalogue.flatMap((c) => {
      const o = ownedAll.get(c.id);
      return o ? [[c.id, o] as const] : [];
    }),
  );
  const wished = new Set(wishlist);

  const filters: Filters = {
    serie,
    vue: sp.vue === "obtenues" || sp.vue === "manquantes" ? sp.vue : "toutes",
    bord: pick<PoliticalSide>(sp.bord, SIDES),
    rarete: pick<Rarity>(sp.rarete, RARITIES),
    epoque: serie === "FIGURES" ? pick<Era>(sp.epoque, ERAS) : [],
    pays: serie === "FIGURES" ? pick<Country>(sp.pays, COUNTRIES) : [],
    doublons: sp.doublons === "1",
  };

  const count = owned.size;
  const total = catalogue.length;
  const pct = total ? Math.round((count / total) * 100) : 0;

  const filterable = catalogue.map((c) => ({
    ...c,
    quantity: owned.get(c.id)?.quantity ?? 0,
  }));
  const visible = filterable.filter((c) => matches(filters, c));
  // L'hémicycle se lit de gauche à droite, tous pays confondus.
  const seats = [...catalogue]
    .sort((a, b) => SIDES[a.side].order - SIDES[b.side].order)
    .map((c) => ({ side: c.side, owned: owned.has(c.id) }));

  return (
    <>
      <TabHeader title="Collection" tokens={user.tokens} unread={user.unread} />
      <div className="flex flex-col gap-4 px-6 pb-5 lg:grid lg:grid-cols-[348px_minmax(0,1fr)] lg:items-start lg:gap-8">
        <div className="flex flex-col gap-4 lg:sticky lg:top-6">
          <nav aria-label="Séries" className="flex rounded-[14px] bg-creux p-1">
            {(Object.keys(SETS) as CardSet[]).map((s) => (
              <Link
                key={s}
                href={filtersToQuery({ ...filters, serie: s, epoque: [], pays: [] })}
                scroll={false}
                aria-current={s === serie ? "page" : undefined}
                className={cn(
                  "flex h-11 flex-1 items-center justify-center rounded-[10px] text-libelle-m",
                  s === serie
                    ? "bg-white text-encre-900 shadow-sm"
                    : "text-encre-600",
                )}
              >
                {SETS[s].label}
              </Link>
            ))}
          </nav>
          <section className="flex flex-col items-center gap-1 rounded-[20px] bg-white px-5 pt-5 pb-4">
            <Hemicycle
              seats={seats}
              className="w-full max-w-[320px]"
              label={`Hémicycle : ${count} sièges occupés sur ${total}`}
            />
            <div className="flex w-full items-end justify-between pt-2">
              <p className="text-libelle-l text-encre-900">
                {count} sur {total}{" "}
                {serie === "FIGURES" ? "figures" : SETS[serie].label.toLowerCase()}
              </p>
              <p className="font-affiche text-affiche-s text-tampon-500">
                {pct} %
              </p>
            </div>
          </section>

          <Link
            href="/collection/wishlist"
            className="flex items-center gap-3 rounded-[14px] bg-white px-4 py-3 text-libelle-l text-encre-900"
          >
            <Heart className="size-5 text-bord-gauche" />
            <span className="flex-1">Ma wishlist</span>
            <span className="text-corps-m text-encre-600">
              {wishlist.length || "vide"}
            </span>
          </Link>
          {ownedAll.size > 0 && (
            <CollectionFilters
              filters={filters}
              cards={filterable.map(
                ({ side, rarity, era, country, quantity }) => ({
                  side,
                  rarity,
                  era,
                  country,
                  quantity,
                }),
              )}
            />
          )}
        </div>
        {ownedAll.size === 0 ? (
          <section className="flex flex-col items-center gap-3 rounded-[20px] bg-white p-6 text-center">
            <h2 className="text-titre-s text-encre-900">
              Ton hémicycle est vide
            </h2>
            <p className="text-corps-m text-encre-600">
              Ouvre ton premier booster pour faire entrer 5 personnalités.
            </p>
            <Link
              href="/boosters"
              className={cn(button.base, button.primary, button.l)}
            >
              <Mail className="size-[22px]" />
              Ouvrir un booster
            </Link>
          </section>
        ) : (
          <div>
            {visible.length === 0 ? (
              <p className="py-8 text-center text-corps-m text-encre-600">
                Aucune carte ne correspond à ces filtres.
              </p>
            ) : (
              <ul className={cn("-mx-2 md:mx-0", cardGrid)}>
                {visible.map((card) => {
                  const q = owned.get(card.id)?.quantity ?? 0;
                  return (
                    // Les longues séries ne dessinent que les cartes proches de l’écran.
                    <li
                      key={card.id}
                      className="[contain-intrinsic-size:108px_150px] [content-visibility:auto]"
                    >
                      <Link
                        href={`/collection/${card.slug}`}
                        aria-label={
                          q ? card.name : `Carte N° ${card.number}, à trouver`
                        }
                        className={cardHover}
                      >
                        {q ? (
                          <CardMini card={card} quantity={q} />
                        ) : (
                          <CardMissing
                            number={card.number}
                            wished={wished.has(card.id)}
                          />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </>
  );
}
