import type { Metadata } from "next";
import Form from "next/form";
import { Search, Users } from "lucide-react";
import { BackHeader, narrow } from "@/components/game/chrome";
import { RequestActions } from "@/components/social/friend-button";
import { PlayerRow } from "@/components/social/player-row";
import { getCatalogue } from "@/lib/game/cards";
import { getPlayer } from "@/lib/game/player";
import { getRelation, listFriends, searchPlayers } from "@/lib/social/friends";

export const instant = false;

export const metadata: Metadata = { title: "Amis" };

function List({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-libelle-s text-encre-600">{title}</h2>
      <ul className="flex flex-col divide-y divide-bordure rounded-[20px] bg-white">{children}</ul>
    </section>
  );
}

export default async function AmisPage({ searchParams }: PageProps<"/amis">) {
  const user = await getPlayer();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 20) : "";
  const [{ friends, received, sent }, results, catalogue] = await Promise.all([
    listFriends(user.id),
    searchPlayers(user.id, q),
    getCatalogue(),
  ]);
  const total = catalogue.length;
  const relations = await Promise.all(results.map((r) => getRelation(user.id, r.id)));
  const label = { none: "", self: "", friends: "Ami", sent: "Demandée", received: "Te demande" } as const;

  return (
    <div className={narrow}>
      <BackHeader title="Amis" href="/profil" />
      <div className="flex flex-col gap-5 px-6 pt-2 pb-5">
        <Form action="/amis" className="flex items-center gap-2 rounded-[14px] bg-white px-4 py-3" role="search">
          <Search className="size-5 text-encre-600" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Chercher un joueur par pseudo"
            autoComplete="off"
            autoCapitalize="none"
            minLength={2}
            maxLength={20}
            className="min-w-0 flex-1 bg-transparent text-corps-m text-encre-900 outline-none placeholder:text-encre-400"
          />
          <button type="submit" className="-my-3 -mr-3 p-3 text-libelle-m text-tampon-500">
            Chercher
          </button>
        </Form>

        {q.length >= 2 && (
          <List title={`Résultats pour « ${q} »`}>
            {results.length === 0 ? (
              <li className="px-4 py-4 text-corps-m text-encre-600">Aucun joueur trouvé.</li>
            ) : (
              results.map((p, i) => (
                <PlayerRow key={p.id} player={p} total={total}>
                  {label[relations[i].status] ? (
                    <span className="text-libelle-s text-encre-600">{label[relations[i].status]}</span>
                  ) : (
                    <span className="text-libelle-m text-tampon-500">Voir</span>
                  )}
                </PlayerRow>
              ))
            )}
          </List>
        )}

        {received.length > 0 && (
          <List title={`Demandes reçues · ${received.length}`}>
            {received.map((r) => (
              <PlayerRow key={r.friendshipId} player={r.player} total={total}>
                <RequestActions friendshipId={r.friendshipId} kind="received" />
              </PlayerRow>
            ))}
          </List>
        )}

        {friends.length > 0 ? (
          <List title={`Mes amis · ${friends.length}`}>
            {friends.map((f) => (
              <PlayerRow key={f.friendshipId} player={f.player} total={total} />
            ))}
          </List>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-[20px] bg-white p-7 text-center">
            <Users className="size-8 text-encre-400" />
            <p className="text-corps-m text-encre-600">
              Tu n’as pas encore d’amis ici. Cherche le pseudo d’un joueur pour lui envoyer une demande.
            </p>
          </div>
        )}

        {sent.length > 0 && (
          <List title="Demandes envoyées">
            {sent.map((s) => (
              <PlayerRow key={s.friendshipId} player={s.player} total={total}>
                <RequestActions friendshipId={s.friendshipId} kind="sent" />
              </PlayerRow>
            ))}
          </List>
        )}
      </div>
    </div>
  );
}
