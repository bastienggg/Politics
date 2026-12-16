import "server-only";
import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const from = process.env.EMAIL_FROM ?? "Politics <onboarding@resend.dev>";

type Mail = { to: string; subject: string; text: string; html?: string };

/**
 * Envoie un e-mail via Resend. Sans RESEND_API_KEY (dev), l'e-mail
 * s'affiche dans la console du serveur.
 */
export async function sendEmail({ to, subject, text, html }: Mail) {
  if (!resend) {
    console.info(`\n📧 [e-mail de dev] À : ${to}\n   Objet : ${subject}\n   ${text}\n`);
    return;
  }
  const { error } = await resend.emails.send({ from, to, subject, text, html: html ?? text });
  if (error) {
    console.error("Échec d'envoi Resend", error);
    throw new Error("Impossible d'envoyer l'e-mail.");
  }
}
