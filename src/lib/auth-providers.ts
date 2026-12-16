import "server-only";

/** Connexions sociales réellement configurées (boutons masqués sinon). */
export const socialProviders = () => ({
  google: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  apple: !!(process.env.APPLE_CLIENT_ID && process.env.APPLE_CLIENT_SECRET),
});
