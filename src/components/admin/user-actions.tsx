"use client";

import { useActionState } from "react";
import {
  adjustTokens,
  banUser,
  deleteUser,
  setUserRole,
  unbanUser,
  type ActionState,
} from "@/lib/admin/actions";
import { DangerButton, Feedback, Field, Panel, PrimaryButton, inputClass } from "@/components/admin/ui";

type Props = {
  userId: string;
  isSelf: boolean;
  role: string;
  banned: boolean;
};

export function UserActions({ userId, isSelf, role, banned }: Props) {
  const [tokenState, tokenAction, tokenPending] = useActionState<ActionState, FormData>(adjustTokens, {});
  const [roleState, roleAction, rolePending] = useActionState<ActionState, FormData>(setUserRole, {});
  const [banState, banAction, banPending] = useActionState<ActionState, FormData>(banUser, {});
  const [unbanState, unbanAction, unbanPending] = useActionState<ActionState, FormData>(unbanUser, {});
  const [deleteState, deleteAction, deletePending] = useActionState<ActionState, FormData>(deleteUser, {});

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel>
        <h2 className="text-titre-s">Ajuster les jetons</h2>
        <Feedback state={tokenState} />
        <form action={tokenAction} className="grid gap-3 sm:grid-cols-[8rem_1fr_auto] sm:items-end">
          <input type="hidden" name="userId" value={userId} />
          <Field label="Montant (+/−)" error={tokenState.errors?.amount}>
            <input name="amount" type="number" step={1} required className={inputClass} />
          </Field>
          <Field label="Motif" error={tokenState.errors?.reason}>
            <input name="reason" required minLength={3} maxLength={120} placeholder="Geste commercial" className={inputClass} />
          </Field>
          <PrimaryButton disabled={tokenPending}>Appliquer</PrimaryButton>
        </form>
      </Panel>

      {!isSelf && (
        <Panel>
          <h2 className="text-titre-s">Rôle</h2>
          <Feedback state={roleState} />
          <form action={roleAction} className="flex items-center gap-3">
            <input type="hidden" name="userId" value={userId} />
            <input type="hidden" name="role" value={role === "admin" ? "user" : "admin"} />
            <p className="flex-1 text-corps-m">
              {role === "admin" ? "Ce compte est administrateur." : "Ce compte est un joueur."}
            </p>
            <PrimaryButton disabled={rolePending}>
              {role === "admin" ? "Retirer les droits admin" : "Promouvoir admin"}
            </PrimaryButton>
          </form>
        </Panel>
      )}

      {!isSelf && (
        <Panel>
          <h2 className="text-titre-s">Suspension</h2>
          {banned ? (
            <>
              <Feedback state={unbanState} />
              <form action={unbanAction}>
                <input type="hidden" name="userId" value={userId} />
                <PrimaryButton disabled={unbanPending}>Lever la suspension</PrimaryButton>
              </form>
            </>
          ) : (
            <>
              <Feedback state={banState} />
              <form action={banAction} className="grid gap-3 sm:grid-cols-[1fr_7rem_auto] sm:items-end">
                <input type="hidden" name="userId" value={userId} />
                <Field label="Motif" error={banState.errors?.reason}>
                  <input name="reason" required minLength={3} maxLength={200} className={inputClass} />
                </Field>
                <Field label="Jours (vide = illimité)" error={banState.errors?.days}>
                  <input name="days" type="number" min={1} max={3650} className={inputClass} />
                </Field>
                <DangerButton disabled={banPending}>Suspendre</DangerButton>
              </form>
            </>
          )}
        </Panel>
      )}

      {!isSelf && (
        <Panel>
          <h2 className="text-titre-s">Supprimer le compte</h2>
          <p className="text-corps-s text-encre-600">
            Supprime définitivement le compte, sa collection, ses boosters, ses annonces et son historique.
          </p>
          <Feedback state={deleteState} />
          <form action={deleteAction} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <input type="hidden" name="userId" value={userId} />
            <Field label="Tape SUPPRIMER pour confirmer" error={deleteState.errors?.confirm}>
              <input name="confirm" autoComplete="off" className={inputClass} />
            </Field>
            <DangerButton disabled={deletePending}>Supprimer</DangerButton>
          </form>
        </Panel>
      )}
    </div>
  );
}
