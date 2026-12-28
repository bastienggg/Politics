/**
 * Services de notification des navigateurs. Le serveur envoie une requête à
 * l'adresse fournie par le joueur : sans cette liste, il pourrait être dirigé
 * vers n'importe quelle machine, y compris du réseau interne.
 */
const HOSTS = ["fcm.googleapis.com", "updates.push.services.mozilla.com"];
const SUFFIXES = [".push.apple.com", ".notify.windows.com", ".push.services.mozilla.com"];

export function isPushEndpoint(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.port || url.username || url.password) return false;
  return HOSTS.includes(url.hostname) || SUFFIXES.some((s) => url.hostname.endsWith(s));
}
