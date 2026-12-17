/**
 * Démarrage du serveur : vérifie toutes les 5 minutes s'il faut prévenir des
 * joueurs que leurs boosters sont prêts (notification push).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const g = globalThis as { __boosterPushTimer?: ReturnType<typeof setInterval> };
  if (g.__boosterPushTimer) return;
  const { pushReadyBoosters } = await import("@/lib/push");
  const { GAME } = await import("@/lib/game/config");
  const tick = () => pushReadyBoosters(GAME.boosterIntervalMs).catch((e) => console.error("[push] boosters", e));
  g.__boosterPushTimer = setInterval(tick, 5 * 60 * 1000);
  setTimeout(tick, 30 * 1000);
}
