import Link from "next/link";
import { EmblemAvatar } from "@/components/game/chrome";
import type { PlayerSummary } from "@/lib/social/friends";
import { toEmblem } from "./emblem";

export function PlayerRow({ player, total, children }: { player: PlayerSummary; total: number; children?: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <Link href={`/joueurs/${encodeURIComponent(player.username)}`} className="flex min-w-0 flex-1 items-center gap-3">
        <EmblemAvatar emblem={toEmblem(player.emblem)} size={44} />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-libelle-l text-encre-900">{player.username}</span>
          <span className="text-corps-s text-encre-600">
            {player.cards} / {total} personnalités
          </span>
        </span>
      </Link>
      {children}
    </li>
  );
}
