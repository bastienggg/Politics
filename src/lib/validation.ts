import { z } from "zod";

/**
 * Schémas de validation partagés entre le client (retour immédiat dans les
 * formulaires) et le serveur (seule vérification qui fait foi).
 * Toute donnée qui vient d'un utilisateur passe par l'un de ces schémas.
 */

/** Texte d'une ligne : espaces superflus retirés, caractères de contrôle refusés. */
export const singleLine = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `${min} caractère${min > 1 ? "s" : ""} minimum.`)
    .max(max, `${max} caractères maximum.`)
    .refine((v) => !/[\u0000-\u001F\u007F]/.test(v), "Caractères non autorisés.");

/** Texte long (biographie) : retours à la ligne permis, autres contrôles refusés. */
export const multiLine = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères maximum.`)
    .refine((v) => !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(v), "Caractères non autorisés.");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Adresse trop longue.")
  .pipe(z.email("Adresse e-mail invalide."));

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `${PASSWORD_MIN} caractères minimum.`)
  .max(PASSWORD_MAX, `${PASSWORD_MAX} caractères maximum.`)
  .regex(/\d/, "Ajoute au moins un chiffre.");

export const displayNameSchema = singleLine(1, 50);

/** Pseudo public : lettres, chiffres et « _ », 3 à 20 caractères. */
export const usernameSchema = z
  .string()
  .trim()
  .min(3, "3 caractères minimum.")
  .max(20, "20 caractères maximum.")
  .regex(/^[A-Za-z0-9_]+$/, "Lettres, chiffres et « _ » uniquement.");

export const otpSchema = z.string().trim().regex(/^\d{6}$/, "Le code contient 6 chiffres.");

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Mot de passe requis.").max(PASSWORD_MAX),
});

export const signUpSchema = z.object({
  name: displayNameSchema,
  email: emailSchema,
  password: passwordSchema,
  // Cases obligatoires de l'écran « Créer un compte ».
  ageConfirmed: z.literal(true, { error: "Il faut avoir 15 ans ou plus." }),
  acceptTerms: z.literal(true, { error: "Accepte les conditions pour continuer." }),
});

/** URL externe : https uniquement. */
export const httpsUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .pipe(z.url({ protocol: /^https$/, error: "Adresse https:// valide attendue." }));

/**
 * Chemin de redirection après connexion : uniquement un chemin interne,
 * pour empêcher les redirections ouvertes (`//site.com`, `https://…`).
 */
export function safeRedirectPath(value: unknown, fallback = "/") {
  if (typeof value !== "string" || value.length > 512) return fallback;
  // Les navigateurs effacent tabulations et retours à la ligne avant de lire
  // une URL : « /\t/site.com » deviendrait « //site.com ». Tout caractère de
  // contrôle est donc refusé, de même que les barres obliques inverses.
  if (/[\u0000-\u001F\u007F\\]/.test(value)) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  // Dernier contrôle : résolu, le chemin doit rester sur le site.
  const base = "https://politics.invalid";
  try {
    const url = new URL(value, base);
    const path = url.pathname + url.search + url.hash;
    // « /./..//site.com » se normalise en « //site.com » : on revérifie le résultat.
    if (url.origin !== base || path.startsWith("//")) return fallback;
    return path;
  } catch {
    return fallback;
  }
}

/** Transforme une erreur Zod en messages par champ, pour les formulaires. */
export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    out[key] ??= issue.message;
  }
  return out;
}
