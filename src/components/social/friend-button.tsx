"use client";

import { useState, useTransition } from "react";
import { Check, Clock, UserMinus, UserPlus, X } from "lucide-react";
import { button } from "@/components/game/chrome";
import { acceptFriendAction, removeFriendAction, requestFriendAction, type SocialState } from "@/lib/social/actions";
import type { Relation } from "@/lib/social/friends";
import { OFFLINE, safely } from "@/lib/safely";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";

/** Bouton d'amitié sur le profil d'un joueur : ajouter, accepter, annuler, retirer. */
export function FriendButton({ targetId, relation: initial }: { targetId: string; relation: Relation }) {
  const [relation, setRelation] = useState(initial);
  const [error, setError] = useState<string>();
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();

  function run(fn: () => Promise<SocialState>, next: (r: SocialState) => Relation) {
    setError(undefined);
    start(async () => {
      const r = await safely(fn, { ok: false, message: OFFLINE } as SocialState);
      if (!r.ok) {
        setError(r.message);
        play("error");
        return;
      }
      setRelation(next(r));
      setConfirm(false);
      play(r.status === "none" ? "tap" : "success");
    });
  }

  if (relation.status === "self") return null;

  let content: React.ReactNode;
  if (relation.status === "none") {
    content = (
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          run(
            () => requestFriendAction(targetId),
            (r) => ({ status: r.status === "friends" ? "friends" : "sent", id: r.id ?? "" }),
          )
        }
        className={cn(button.base, button.primary, button.l)}
      >
        <UserPlus className="size-5" /> Ajouter en ami
      </button>
    );
  } else if (relation.status === "received") {
    const id = relation.id;
    content = (
      <div className="flex w-full gap-2">
        <button type="button" disabled={pending} onClick={() => run(() => acceptFriendAction(id), () => ({ status: "friends", id }))} className={cn(button.base, button.primary, button.l)}>
          <Check className="size-5" /> Accepter
        </button>
        <button type="button" disabled={pending} onClick={() => run(() => removeFriendAction(id), () => ({ status: "none" }))} aria-label="Refuser" className={cn(button.base, button.secondary, "px-5")}>
          <X className="size-5" />
        </button>
      </div>
    );
  } else if (relation.status === "sent") {
    const id = relation.id;
    content = (
      <button
        type="button"
        disabled={pending || !id}
        onClick={() => run(() => removeFriendAction(id), () => ({ status: "none" }))}
        className={cn(button.base, button.secondary, button.l)}
      >
        <Clock className="size-5" /> Demande envoyée · Annuler
      </button>
    );
  } else {
    const id = relation.id;
    content = confirm ? (
      <div className="flex w-full gap-2">
        <button type="button" disabled={pending || !id} onClick={() => run(() => removeFriendAction(id), () => ({ status: "none" }))} className={cn(button.base, "w-full bg-erreur px-6 py-4 text-white")}>
          Retirer de mes amis
        </button>
        <button type="button" onClick={() => setConfirm(false)} className={cn(button.base, button.secondary, "px-5")}>
          Non
        </button>
      </div>
    ) : (
      <button type="button" onClick={() => setConfirm(true)} className={cn(button.base, button.secondary, button.l)}>
        <UserMinus className="size-5" /> Vous êtes amis
      </button>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      {content}
      {error && (
        <p role="alert" className="text-corps-s text-erreur">
          {error}
        </p>
      )}
    </div>
  );
}

/** Accepter / refuser une demande dans la liste « Amis ». */
export function RequestActions({ friendshipId, kind }: { friendshipId: string; kind: "received" | "sent" }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState<string>();

  if (done) return <span className="text-libelle-s text-encre-600">{done}</span>;
  return (
    <div className="flex shrink-0 gap-1.5">
      {kind === "received" && (
        <button
          type="button"
          disabled={pending}
          aria-label="Accepter"
          onClick={() =>
            start(async () => {
              const r = await safely(() => acceptFriendAction(friendshipId), { ok: false, message: "Réessaie" });
              setDone(r.ok ? "Amis !" : (r.message ?? "Erreur"));
              play(r.ok ? "success" : "error");
            })
          }
          className="flex size-10 items-center justify-center rounded-full bg-tampon-500 text-white"
        >
          <Check className="size-5" />
        </button>
      )}
      <button
        type="button"
        disabled={pending}
        aria-label={kind === "received" ? "Refuser" : "Annuler la demande"}
        onClick={() =>
          start(async () => {
            const r = await safely(() => removeFriendAction(friendshipId), { ok: false });
            if (!r.ok) return setDone("Réessaie");
            setDone(kind === "received" ? "Refusée" : "Annulée");
            play("tap");
          })
        }
        className="flex size-10 items-center justify-center rounded-full bg-creux text-encre-900"
      >
        <X className="size-5" />
      </button>
    </div>
  );
}
