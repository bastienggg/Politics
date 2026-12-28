"use client";

import { useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Tag } from "lucide-react";
import { CardMini } from "@/components/game/card-mini";
import { button, formatTokens } from "@/components/game/chrome";
import { buyListingAction } from "@/lib/game/actions";
import type { CardData } from "@/lib/game/cards";
import { useResetOnLeave, useSheet } from "@/components/shared/use-sheet";
import { OFFLINE, safely } from "@/lib/safely";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { Price, sheetPanel } from "./market-ui";

/** Bouton d'achat, feuille de confirmation (26) et solde insuffisant (28). */
export function BuyPanel({
  listingId,
  price,
  balance,
  card,
}: {
  listingId: string;
  price: number;
  balance: number;
  card: CardData;
}) {
  const [sheet, setSheet] = useState<"confirm" | "missing" | null>(null);
  const [missing, setMissing] = useState(Math.max(0, price - balance));
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const panel = useRef<HTMLDivElement>(null);
  useSheet(panel, sheet !== null, () => !pending && setSheet(null));
  useResetOnLeave(() => setSheet(null));

  function open() {
    setError(undefined);
    setSheet(balance < price ? "missing" : "confirm");
  }

  function buy() {
    start(async () => {
      const r = await safely(() => buyListingAction(listingId), { error: OFFLINE, missing: undefined });
      if (r?.missing) {
        setMissing(r.missing);
        setSheet("missing");
      } else if (r?.error) {
        setError(r.error);
        play("error");
      }
    });
  }

  return (
    <>
      <div className="pt-1 pb-4">
        <button
          type="button"
          onClick={open}
          className={cn(button.base, button.primary, button.l)}
        >
          Acheter pour {formatTokens(price)} jetons
        </button>
      </div>
      {sheet &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-encre-900/50 lg:items-center lg:p-6"
            onClick={() => !pending && setSheet(null)}
          >
            <div
              ref={panel}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-labelledby="buy-title"
              onClick={(e) => e.stopPropagation()}
              className={sheetPanel}
              style={{
                paddingBottom: "max(24px, env(safe-area-inset-bottom))",
              }}
            >
              <span
                aria-hidden
                className="mx-auto h-1 w-10 rounded-full bg-encre-400"
              />
              {sheet === "confirm" ? (
                <>
                  <h2 id="buy-title" className="text-titre-l text-encre-900">
                    Acheter {card.shortName} ?
                  </h2>
                  <div className="flex items-center gap-4">
                    <CardMini card={card} width={100} />
                    <dl className="flex flex-1 flex-col divide-y divide-bordure">
                      {[
                        ["Prix", price],
                        ["Ton solde", balance],
                        ["Après l’achat", balance - price],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="flex items-center justify-between py-2.5"
                        >
                          <dt className="text-corps-m text-encre-600">
                            {label}
                          </dt>
                          <dd>
                            <Price value={value as number} size="s" />
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                  {error && (
                    <p
                      role="alert"
                      className="rounded-[14px] bg-erreur-fond px-4 py-3 text-libelle-s text-erreur"
                    >
                      {error}
                    </p>
                  )}
                  <div className="flex flex-col items-center gap-2">
                    <button
                      type="button"
                      onClick={buy}
                      disabled={pending || !!error}
                      className={cn(button.base, button.primary, button.l)}
                    >
                      {pending ? "Achat en cours…" : "Confirmer l’achat"}
                    </button>
                    {error ? (
                      <Link
                        href="/marche"
                        className="py-2 text-libelle-m text-tampon-500"
                      >
                        Retour au marché
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSheet(null)}
                        disabled={pending}
                        className="py-2 text-libelle-m text-tampon-500"
                      >
                        Annuler
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <h2 id="buy-title" className="text-titre-l text-encre-900">
                    Il te manque {formatTokens(missing)} jetons
                  </h2>
                  <p className="text-corps-l text-encre-600">
                    Cette carte coûte {formatTokens(price)} jetons et tu en as{" "}
                    {formatTokens(balance)}. Les jetons se gagnent en jouant,
                    ils ne s’achètent pas.
                  </p>
                  <div className="flex flex-col items-center gap-2">
                    <Link
                      href="/collection/doublons"
                      className={cn(button.base, button.primary, button.l)}
                    >
                      <Tag className="size-5" />
                      Vendre mes doublons
                    </Link>
                    <button
                      type="button"
                      onClick={() => setSheet(null)}
                      className="py-2 text-libelle-m text-tampon-500"
                    >
                      Fermer
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
