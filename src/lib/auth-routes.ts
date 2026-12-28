/**
 * Seules routes d'authentification ouvertes sur Internet. Better Auth et ses
 * plugins en publient une cinquantaine (connexion par code, changement de nom,
 * administration…) : celles que le jeu n'utilise pas échapperaient à nos
 * contrôles (âge, conditions, mot de passe). Tout le reste répond 404.
 */
const OPEN = new Set([
  "GET /get-session",
  "GET /error",
  "POST /sign-up/email",
  "POST /sign-in/email",
  "POST /sign-in/social",
  "POST /sign-out",
  "POST /request-password-reset",
  "POST /reset-password",
  "POST /email-otp/send-verification-otp",
  "POST /email-otp/verify-email",
]);

/** Routes à paramètre : retour de Google ou d'Apple, lien « mot de passe oublié ». */
const OPEN_PATTERNS = [/^(GET|POST) \/callback\/(google|apple)$/, /^GET \/reset-password\/[A-Za-z0-9_-]+$/];

export function isOpenAuthRoute(method: string, pathname: string) {
  const route = `${method} ${pathname.replace(/^\/api\/auth/, "")}`;
  return OPEN.has(route) || OPEN_PATTERNS.some((p) => p.test(route));
}
