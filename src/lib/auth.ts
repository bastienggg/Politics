import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { GAME } from "@/lib/game/config";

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
  database: prismaAdapter(db, { provider: "postgresql" }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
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
        // Bonus de bienvenue : 200 jetons et un booster.
        after: async (user) => {
          await db.$transaction([
            db.user.update({
              where: { id: user.id },
              data: { tokens: { increment: GAME.welcomeTokens }, lastBoosterGrantAt: new Date() },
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
    nextCookies(), // doit rester le dernier plugin
  ],
});

export type Session = typeof auth.$Infer.Session;
