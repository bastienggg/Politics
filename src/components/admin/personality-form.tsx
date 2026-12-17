"use client";

import { startTransition, useActionState, useState } from "react";
import type { CareerStep, Personality } from "@/generated/prisma/client";
import { deletePersonality, savePersonality, type ActionState } from "@/lib/admin/actions";
import { DangerButton, Feedback, Field, Panel, PrimaryButton, inputClass } from "@/components/admin/ui";
import { countryOptions, eraOptions, rarityOptions, sideOptions } from "@/components/admin/labels";

type Props = { personality?: Personality & { career: CareerStep[] }; created?: boolean };

export function PersonalityForm({ personality: p, created }: Props) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    savePersonality,
    created ? { ok: true, message: "Carte créée." } : {},
  );
  const [deleteState, deleteAction, deleting] = useActionState<ActionState, FormData>(deletePersonality, {});
  const [steps, setSteps] = useState(
    () => p?.career.map((s) => ({ key: s.id, period: s.period, title: s.title })) ?? [],
  );
  const e = state.errors ?? {};

  return (
    <div className="flex flex-col gap-6">
      <form
        // Soumission manuelle : React ne vide pas les champs, la saisie reste en cas d'erreur.
        onSubmit={(ev) => {
          ev.preventDefault();
          const data = new FormData(ev.currentTarget);
          startTransition(() => action(data));
        }}
        className="flex flex-col gap-6"
        noValidate
      >
        {p && <input type="hidden" name="id" value={p.id} />}
        <Feedback state={state} />

        <Panel className="grid gap-4 md:grid-cols-2">
          <h2 className="text-titre-s md:col-span-2">Identité</h2>
          <Field label="Nom complet" error={e.name}>
            <input name="name" defaultValue={p?.name} required maxLength={80} className={inputClass} aria-invalid={!!e.name} />
          </Field>
          <Field label="Nom court (listes)" error={e.shortName}>
            <input name="shortName" defaultValue={p?.shortName} required maxLength={40} className={inputClass} aria-invalid={!!e.shortName} />
          </Field>
          <Field label="Slug (vide = généré depuis le nom)" error={e.slug}>
            <input name="slug" defaultValue={p?.slug} maxLength={80} pattern="[a-z0-9-]+" className={inputClass} aria-invalid={!!e.slug} />
          </Field>
          <Field label="Parti ou famille politique" error={e.party}>
            <input name="party" defaultValue={p?.party ?? ""} maxLength={60} className={inputClass} />
          </Field>
          <Field label="Année de naissance" error={e.birthYear}>
            <input name="birthYear" type="number" min={1700} max={2100} defaultValue={p?.birthYear ?? ""} className={inputClass} aria-invalid={!!e.birthYear} />
          </Field>
          <Field label="Année de décès" error={e.deathYear}>
            <input name="deathYear" type="number" min={1700} max={2100} defaultValue={p?.deathYear ?? ""} className={inputClass} aria-invalid={!!e.deathYear} />
          </Field>
        </Panel>

        <Panel className="grid gap-4 md:grid-cols-5">
          <h2 className="text-titre-s md:col-span-5">Jeu</h2>
          <Field label="Rareté" error={e.rarity}>
            <select name="rarity" defaultValue={p?.rarity ?? "COMMUNE"} className={inputClass}>
              {rarityOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Bord politique" error={e.side}>
            <select name="side" defaultValue={p?.side ?? "CENTRE"} className={inputClass}>
              {sideOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Pays" error={e.country}>
            <select name="country" defaultValue={p?.country ?? "FRANCE"} className={inputClass}>
              {countryOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Époque" error={e.era}>
            <select name="era" defaultValue={p?.era ?? "CINQUIEME_REPUBLIQUE"} className={inputClass}>
              {eraOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Place dans l’hémicycle" error={e.seatOrder}>
            <input name="seatOrder" type="number" min={0} max={999} defaultValue={p?.seatOrder ?? 0} className={inputClass} />
          </Field>
        </Panel>

        <Panel className="grid gap-4">
          <h2 className="text-titre-s">Fiche</h2>
          <Field label="Accroche" error={e.tagline}>
            <input name="tagline" defaultValue={p?.tagline ?? ""} maxLength={160} className={inputClass} />
          </Field>
          <Field label="Biographie (d’après Wikipédia)" error={e.biography}>
            <textarea
              name="biography"
              defaultValue={p?.biography ?? ""}
              maxLength={4000}
              rows={6}
              className={`${inputClass} h-auto py-2`}
            />
          </Field>

          <div className="flex flex-col gap-2">
            <span className="text-libelle-s text-encre-600">Parcours</span>
            {e.career && <span className="text-corps-s text-erreur">{e.career}</span>}
            {steps.map((s, i) => (
              <div key={s.key} className="grid grid-cols-[8rem_1fr_auto] gap-2">
                <input
                  name={`career.${i}.period`}
                  defaultValue={s.period}
                  placeholder="1974–1979"
                  maxLength={30}
                  aria-invalid={!!e[`career.${i}.period`]}
                  className={inputClass}
                />
                <input
                  name={`career.${i}.title`}
                  defaultValue={s.title}
                  placeholder="Ministre de la Santé"
                  maxLength={160}
                  aria-invalid={!!e[`career.${i}.title`]}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setSteps((all) => all.filter((x) => x.key !== s.key))}
                  className="h-10 rounded-carte px-3 text-libelle-s text-erreur hover:bg-erreur-fond"
                >
                  Retirer
                </button>
              </div>
            ))}
            {steps.length < 20 && (
              <button
                type="button"
                onClick={() => setSteps((all) => [...all, { key: crypto.randomUUID(), period: "", title: "" }])}
                className="self-start text-libelle-s text-tampon-500"
              >
                + Ajouter une étape
              </button>
            )}
          </div>
        </Panel>

        <Panel className="grid gap-4 md:grid-cols-2">
          <h2 className="text-titre-s md:col-span-2">Sources et image</h2>
          <Field label="Image (/cartes/nom.webp ou https://upload.wikimedia.org/…)" error={e.imageUrl}>
            <input name="imageUrl" type="text" defaultValue={p?.imageUrl ?? ""} maxLength={2048} className={inputClass} aria-invalid={!!e.imageUrl} />
          </Field>
          <Field label="Crédit photo" error={e.imageCredit}>
            <input name="imageCredit" defaultValue={p?.imageCredit ?? ""} maxLength={200} className={inputClass} />
          </Field>
          <Field label="Licence de l’image" error={e.imageLicense}>
            <input name="imageLicense" defaultValue={p?.imageLicense ?? ""} maxLength={60} placeholder="CC BY-SA 4.0" className={inputClass} />
          </Field>
          <Field label="Article Wikipédia" error={e.wikipediaUrl}>
            <input name="wikipediaUrl" type="url" defaultValue={p?.wikipediaUrl ?? ""} maxLength={2048} className={inputClass} aria-invalid={!!e.wikipediaUrl} />
          </Field>
          <Field label="Identifiant Wikidata" error={e.wikidataId}>
            <input name="wikidataId" defaultValue={p?.wikidataId ?? ""} maxLength={13} placeholder="Q47152" className={inputClass} aria-invalid={!!e.wikidataId} />
          </Field>
        </Panel>

        <PrimaryButton type="submit" disabled={pending} className="self-start">
          {pending ? "Enregistrement…" : p ? "Enregistrer les modifications" : "Créer la carte"}
        </PrimaryButton>
      </form>

      {p && (
        <Panel>
          <h2 className="text-titre-s">Supprimer la carte</h2>
          <p className="text-corps-s text-encre-600">
            Possible seulement si aucun joueur ne la possède. Sinon, change plutôt sa rareté.
          </p>
          <Feedback state={deleteState} />
          <form
            action={deleteAction}
            onSubmit={(ev) => {
              if (!confirm(`Supprimer définitivement ${p.name} ?`)) ev.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={p.id} />
            <DangerButton disabled={deleting}>Supprimer</DangerButton>
          </form>
        </Panel>
      )}
    </div>
  );
}
