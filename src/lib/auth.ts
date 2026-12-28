import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin, emailOTP } from "better-auth/plugins";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { GAME } from "@/lib/game/config";
import { emailSchema, otpSchema, PASSWORD_MAX, PASSWORD_MIN, passwordSchema, signUpSchema } from "@/lib/validation";

const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

/** Vérifie côté serveur le corps des requêtes d'authentification sensibles. */
const validateAuthInput = createAuthMiddleware(async (ctx) => {
  const body = (ctx.body ?? {}) as Record<string, unknown>;
  const fail = (message: string) => {
    throw new APIError("BAD_REQUEST", { message });
  };

  switch (ctx.path) {
    case "/sign-up/email": {
      const parsed = signUpSchema.safeParse(body);
      if (!parsed.success) fail(parsed.error.issues[0].message);
      break;
    }
    case "/sign-in/email":
    case "/request-password-reset": {
      if (!emailSchema.safeParse(body.email).success) fail("Adresse e-mail invalide.");
      break;
    }
    case "/email-otp/send-verification-otp": {
      if (!emailSchema.safeParse(body.email).success) fail("Adresse e-mail invalide.");
      // Seul usage prévu : vérifier l'adresse. Pas de connexion ni de mot de passe par code.
      if (body.type !== "email-verification") fail("Demande invalide.");
      break;
    }
    case "/reset-password": {
      const parsed = passwordSchema.safeParse(body.newPassword);
      if (!parsed.success) fail(parsed.error.issues[0].message);
      break;
    }
    case "/email-otp/verify-email": {
      if (!emailSchema.safeParse(body.email).success) fail("Adresse e-mail invalide.");
      if (!otpSchema.safeParse(body.otp).success) fail("Le code contient 6 chiffres.");
      break;
    }
  }
});

const socialProviders = {
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        },
      }
    : {}),
  ...(process.env.APPLE_CLIENT_ID && process.env.APPLE_CLIENT_SECRET
    ? {
        apple: {
          clientId: process.env.APPLE_CLIENT_ID,
          clientSecret: process.env.APPLE_CLIENT_SECRET,
        },
      }
    : {}),
};

export const auth = betterAuth({
  appName: "Politics",
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [baseURL],

  // Limitation des tentatives (actif en production, en mémoire : une seule instance).
  rateLimit: {
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
      "/request-password-reset": { window: 300, max: 3 },
      "/reset-password": { window: 300, max: 5 },
      "/email-otp/send-verification-otp": { window: 300, max: 3 },
      "/email-otp/verify-email": { window: 60, max: 5 },
    },
  },

  advanced: {
    // Derrière Caddy : l'IP réelle du visiteur arrive dans X-Forwarded-For.
    ipAddress: { ipAddressHeaders: ["x-forwarded-for"] },
    useSecureCookies: baseURL.startsWith("https://"),
  },

  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 jours
    updateAge: 60 * 60 * 24,
  },

  hooks: { before: validateAuthInput },
  database: prismaAdapter(db, { provider: "postgresql" }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN,
    maxPasswordLength: PASSWORD_MAX,
    revokeSessionsOnPasswordReset: true,
    requireEmailVerification: true,
    // Écran « Mot de passe oublié » : on envoie un lien.
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Réinitialise ton mot de passe Politics",
        text: `Pour choisir un nouveau mot de passe, ouvre ce lien : ${url}\nIl expire dans 1 heure.`,
      });
    },
  },

  // Après l'écran « Code de vérification », on enchaîne directement sur « Pseudo et avatar ».
  emailVerification: {
    autoSignInAfterVerification: true,
    // Un compte non vérifié qui tente de se connecter reçoit un nouveau code.
    sendOnSignIn: true,
  },

  socialProviders,

  user: {
    additionalFields: {
      username: { type: "string", required: false, input: false },
      emblem: { type: "string", required: false, input: false },
      tokens: { type: "number", required: false, input: false },
      onboardedAt: { type: "date", required: false, input: false },
    },
  },

  databaseHooks: {
    user: {
      create: {
        // Bonus de bienvenue : 200 jetons et un lot de 5 boosters.
        after: async (user) => {
          await db.$transaction([
            db.user.update({
              where: { id: user.id },
              data: {
                tokens: { increment: GAME.welcomeTokens },
                lastBoosterGrantAt: new Date(),
                // L'inscription par e-mail exige ces deux cases (voir validateAuthInput).
                termsAcceptedAt: new Date(),
                ageConfirmedAt: new Date(),
              },
            }),
            db.tokenTransaction.create({
              data: {
                userId: user.id,
                type: "WELCOME",
                amount: GAME.welcomeTokens,
                label: "Bienvenue dans Politics",
              },
            }),
            db.booster.createMany({
              data: Array.from({ length: GAME.welcomeBoosters }, () => ({
                userId: user.id,
                source: "WELCOME" as const,
              })),
            }),
            db.notification.create({
              data: {
                userId: user.id,
                type: "SYSTEM",
                title: `Bienvenue ! ${GAME.welcomeTokens} jetons pour commencer`,
                href: "/boosters",
              },
            }),
          ]);
        },
      },
    },
  },

  plugins: [
    // Écran « Code de vérification » : code à 6 chiffres envoyé à l'inscription.
    emailOTP({
      otpLength: 6,
      expiresIn: 10 * 60,
      sendVerificationOnSignUp: true,
      overrideDefaultEmailVerification: true,
      async sendVerificationOTP({ email, otp, type }) {
        const subject =
          type === "forget-password"
            ? "Ton code pour changer de mot de passe"
            : "Ton code de vérification Politics";
        await sendEmail({
          to: email,
          subject,
          text: `Ton code : ${otp}\nIl est valable 10 minutes.`,
        });
      },
    }),
    // Rôles (user / admin), bannissement et gestion des comptes depuis l'espace admin.
    admin({ defaultRole: "user", adminRoles: ["admin"] }),
    nextCookies(), // doit rester le dernier plugin
  ],
});

export type Session = typeof auth.$Infer.Session;
