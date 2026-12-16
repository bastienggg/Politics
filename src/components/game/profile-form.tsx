"use client";

import { useActionState, useEffect, useState } from "react";
import { AuthBody } from "@/components/auth/screen";
import { Field } from "@/components/auth/ui";
import { checkUsername, saveProfile, type GameActionState } from "@/lib/game/actions";
import { EMBLEM_IDS, EMBLEMS, type Emblem } from "@/lib/game/config";
import { usernameSchema } from "@/lib/validation";
import { cn } from "@/lib/utils";
import { button, EmblemAvatar } from "./chrome";

/** Formulaire de l'écran « Pseudo et avatar ». */
export function ProfileForm({ username, emblem, editing = false }: { username: string; emblem: Emblem; editing?: boolean }) {
  const [state, action, pending] = useActionState<GameActionState, FormData>(saveProfile, {});
  const [name, setName] = useState(username);
  const [chosen, setChosen] = useState<Emblem>(emblem);
  // Rechargement complet après l'enregistrement (voir saveProfile).
  useEffect(() => {
    // Rechargement complet voulu (cache de session).
    if (state.ok && state.next) window.location.assign(state.next);
  }, [state]);
  const [checked, setChecked] = useState<{ name: string; ok: boolean; message: string } | null>(null);

  // Vérifie la disponibilité du pseudo une demi-seconde après la frappe.
  useEffect(() => {
    if (!usernameSchema.safeParse(name).success || name === username) return;
    const t = setTimeout(() => checkUsername(name).then((r) => setChecked({ name, ...r })), 500);
    return () => clearTimeout(t);
  }, [name, username]);

  // Réponse valable seulement pour le pseudo actuellement saisi.
  const availability = checked?.name === name ? checked : null;
  const localError = name && !usernameSchema.safeParse(name).success ? usernameSchema.safeParse(name).error?.issues[0].message : undefined;
  const error = state.errors?.username ?? localError ?? (availability && !availability.ok ? availability.message : undefined);

  return (
    <form action={action} noValidate className="flex flex-1 flex-col">
      <AuthBody
        actions={
          <button type="submit" disabled={pending || state.ok} className={cn(button.base, button.primary, button.l)}>
            {pending || state.ok ? "Enregistrement…" : editing ? "Enregistrer" : "Continuer"}
          </button>
        }
      >
        <div className="flex justify-center">
          <EmblemAvatar emblem={chosen} size={120} />
        </div>
        <Field
          label="Pseudo"
          name="username"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="username"
          maxLength={20}
          error={error}
          help={availability?.ok ? availability.message : "3 à 20 caractères : lettres, chiffres et « _ »."}
          helpTone={availability?.ok ? "success" : "neutral"}
        />
        <fieldset className="flex flex-col gap-5">
          <legend className="mb-5 text-titre-s text-encre-900">Choisis ton emblème</legend>
          <div className="grid grid-cols-4 justify-items-center gap-y-5">
            {EMBLEM_IDS.map((id) => (
              <label
                key={id}
                className={cn(
                  "cursor-pointer rounded-full border-[3px] p-1 transition has-focus-visible:ring-2 has-focus-visible:ring-tampon-500/50",
                  chosen === id ? "border-tampon-500" : "border-transparent",
                )}
              >
                <input
                  type="radio"
                  name="emblem"
                  value={id}
                  checked={chosen === id}
                  onChange={() => setChosen(id)}
                  className="sr-only"
                  aria-label={EMBLEMS[id].label}
                />
                <EmblemAvatar emblem={id} />
              </label>
            ))}
          </div>
          {state.errors?.emblem && <p className="text-corps-s text-erreur">{state.errors.emblem}</p>}
        </fieldset>
      </AuthBody>
    </form>
  );
}
