"use client";

import { useLinkStatus } from "next/link";

/** À placer dans un `<Link>` : il réagit dès l'appui, avant la réponse du serveur (voir globals.css). */
export function LinkHint() {
  const { pending } = useLinkStatus();
  return pending ? <span hidden data-pending /> : null;
}
