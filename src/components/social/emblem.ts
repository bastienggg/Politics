import { EMBLEM_IDS, type Emblem } from "@/lib/game/config";

/** Emblème enregistré, ou le ballon par défaut. */
export const toEmblem = (e: string | null | undefined): Emblem =>
  (EMBLEM_IDS as readonly string[]).includes(e ?? "") ? (e as Emblem) : "ballon";
