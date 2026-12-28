import { unstable_rethrow } from "next/navigation";

export const OFFLINE = "Connexion perdue. Vérifie ton réseau et réessaie.";

/**
 * Appelle une action du serveur depuis un composant. Sans réseau, l'appel
 * échoue : on rend `fallback` au lieu de laisser la page planter.
 */
export async function safely<T, F>(run: () => Promise<T>, fallback: F): Promise<T | F> {
  try {
    return await run();
  } catch (e) {
    // Une redirection passe aussi par une exception : Next.js doit la recevoir.
    unstable_rethrow(e);
    return fallback;
  }
}
