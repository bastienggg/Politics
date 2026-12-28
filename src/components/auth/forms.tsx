"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { button } from "@/components/game/chrome";
import { cn } from "@/lib/utils";
import {
  emailSchema,
  fieldErrors,
  otpSchema,
  passwordSchema,
  safeRedirectPath,
  signInSchema,
  signUpSchema,
} from "@/lib/validation";
import { AuthBody } from "./screen";
import { Checkbox, Divider, Field, FormAlert } from "./ui";

type Social = { google: boolean; apple: boolean };

function SocialButtons({ social, next }: { social: Social; next?: string }) {
  if (!social.google && !social.apple) return null;
  const go = (provider: "google" | "apple") =>
    authClient.signIn.social({ provider, callbackURL: safeRedirectPath(next ?? null, "/boosters") });
  return (
    <>
      <Divider />
      {social.google && (
        <button type="button" onClick={() => go("google")} className={cn(button.base, button.secondary, button.l)}>
          Continuer avec Google
        </button>
      )}
      {social.apple && (
        <button type="button" onClick={() => go("apple")} className={cn(button.base, button.secondary, button.l)}>
          Continuer avec Apple
        </button>
      )}
    </>
  );
}

/** Nom affiché par défaut (le pseudo est choisi juste après). */
const defaultName = (email: string) => email.split("@")[0].slice(0, 50) || "Joueur";

// ─────────────────────────────────────────────────────────────
// 02 Inscription
// ─────────────────────────────────────────────────────────────

export function SignUpForm({ social }: { social: Social }) {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const data = {
      email,
      password: String(form.get("password") ?? ""),
      name: defaultName(email.trim()),
      ageConfirmed: form.get("ageConfirmed") === "on",
      acceptTerms: form.get("acceptTerms") === "on",
    };
    const parsed = signUpSchema.safeParse(data);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setPending(true);
    const { error } = await authClient.signUp.email(parsed.data as Parameters<typeof authClient.signUp.email>[0]);
    setPending(false);
    if (error) {
      if (error.status === 429) setFormError("Trop de tentatives. Réessaie dans quelques minutes.");
      else if (error.code === "USER_ALREADY_EXISTS" || error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL")
        setFormError("Un compte existe déjà avec cette adresse. Connecte-toi ou réinitialise ton mot de passe.");
      else setFormError(error.message ?? "Inscription impossible pour le moment.");
      return;
    }
    router.push(`/verification?email=${encodeURIComponent(parsed.data.email)}`);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col">
      <AuthBody
        actions={
          <>
            <button type="submit" disabled={pending} className={cn(button.base, button.primary, button.l)}>
              {pending ? "Création…" : "Créer mon compte"}
            </button>
            <Link href="/connexion" className="p-3 text-libelle-s text-tampon-500">
              Déjà inscrit ? Se connecter
            </Link>
          </>
        }
      >
        {formError && <FormAlert>{formError}</FormAlert>}
        <Field label="Adresse e-mail" name="email" type="email" autoComplete="email" inputMode="email" maxLength={254} error={errors.email} />
        <Field
          label="Mot de passe"
          name="password"
          type="password"
          autoComplete="new-password"
          maxLength={128}
          error={errors.password}
          help="8 caractères minimum, dont un chiffre."
        />
        <Checkbox name="ageConfirmed" error={errors.ageConfirmed}>
          J’ai 15 ans ou plus.
        </Checkbox>
        <Checkbox name="acceptTerms" error={errors.acceptTerms}>
          J’accepte les{" "}
          <Link href="/regles" className="underline underline-offset-2">
            conditions d’utilisation et la politique de confidentialité
          </Link>
          .
        </Checkbox>
        <SocialButtons social={social} />
      </AuthBody>
    </form>
  );
}

// ─────────────────────────────────────────────────────────────
// 03 Connexion
// ─────────────────────────────────────────────────────────────

export function LoginForm({ social }: { social: Social }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const parsed = signInSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setPending(true);
    const { error } = await authClient.signIn.email(parsed.data);
    setPending(false);
    if (error) {
      if (error.code === "EMAIL_NOT_VERIFIED") {
        // Better Auth renvoie un nouveau code à la tentative de connexion.
        router.push(`/verification?email=${encodeURIComponent(parsed.data.email)}`);
      } else if (error.status === 429) {
        setFormError("Trop de tentatives. Réessaie dans une minute.");
      } else if (error.code === "BANNED_USER") {
        setFormError("Ce compte a été suspendu.");
      } else {
        setFormError(
          "L’e-mail ou le mot de passe ne correspond à aucun compte. Vérifie ta saisie ou réinitialise ton mot de passe.",
        );
        setErrors({ password: " " });
      }
      return;
    }
    // Rechargement complet : aucune page en cache d'une autre session.
    // Rechargement complet voulu (cache de session).
    window.location.assign(safeRedirectPath(next, "/boosters"));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col">
      <AuthBody
        actions={
          <>
            <button type="submit" disabled={pending} className={cn(button.base, button.primary, button.l)}>
              {pending ? "Connexion…" : "Se connecter"}
            </button>
            <Link href="/inscription" className="p-3 text-libelle-s text-tampon-500">
              Pas encore de compte ? S’inscrire
            </Link>
          </>
        }
      >
        {params.get("reinitialise") === "1" && !formError && (
          <p role="status" className="rounded-[14px] bg-succes-fond p-4 text-corps-m text-succes">
            Mot de passe modifié. Tu peux te connecter.
          </p>
        )}
        {formError && <FormAlert>{formError}</FormAlert>}
        <Field label="Adresse e-mail" name="email" type="email" autoComplete="email" inputMode="email" maxLength={254} error={errors.email} />
        <Field
          label="Mot de passe"
          name="password"
          type="password"
          autoComplete="current-password"
          maxLength={128}
          error={errors.password?.trim() ? errors.password : undefined}
          aria-invalid={!!errors.password}
        />
        <Link href="/mot-de-passe" className={cn("-my-2 self-start py-3 text-libelle-m", formError ? "self-center" : "", "text-tampon-500")}>
          {formError ? "Réinitialiser mon mot de passe" : "Mot de passe oublié ?"}
        </Link>
        <SocialButtons social={social} next={next ?? undefined} />
      </AuthBody>
    </form>
  );
}

// ─────────────────────────────────────────────────────────────
// 05 Code de vérification
// ─────────────────────────────────────────────────────────────

const RESEND_DELAY = 60;

export function OtpForm() {
  const params = useSearchParams();
  const email = emailSchema.safeParse(params.get("email"));
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [wait, setWait] = useState(RESEND_DELAY);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (!email.success) {
    return (
      <AuthBody actions={<Link href="/inscription" className={cn(button.base, button.primary, button.l)}>Créer un compte</Link>}>
        <p className="text-corps-m text-encre-600">Ce lien est incomplet. Recommence l’inscription ou connecte-toi.</p>
      </AuthBody>
    );
  }

  const code = digits.join("");

  function setDigit(i: number, value: string) {
    const clean = value.replace(/\D/g, "");
    if (clean.length > 1) {
      // Collage d'un code complet.
      const next = clean.slice(0, 6).split("");
      setDigits([...next, ...Array(6 - next.length).fill("")]);
      inputs.current[Math.min(next.length, 5)]?.focus();
      return;
    }
    setDigits((d) => d.map((v, j) => (j === i ? clean : v)));
    if (clean && i < 5) inputs.current[i + 1]?.focus();
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!email.success) return;
    const otp = otpSchema.safeParse(code);
    if (!otp.success) {
      setError(otp.error.issues[0].message);
      return;
    }
    setError(null);
    setPending(true);
    const { error } = await authClient.emailOtp.verifyEmail({ email: email.data, otp: otp.data });
    setPending(false);
    if (error) {
      setError(error.status === 429 ? "Trop d’essais. Patiente une minute." : "Ce code n’est pas le bon ou a expiré.");
      setDigits(Array(6).fill(""));
      inputs.current[0]?.focus();
      return;
    }
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- rechargement voulu (cache de session)
    window.location.assign("/bienvenue/profil");
  }

  async function resend() {
    if (!email.success) return;
    setWait(RESEND_DELAY);
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email: email.data, type: "email-verification" });
    setInfo(error ? "Envoi impossible pour le moment." : "Nouveau code envoyé.");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col">
      <AuthBody
        actions={
          <>
            <button type="submit" disabled={pending || code.length < 6} className={cn(button.base, button.primary, button.l)}>
              {pending ? "Vérification…" : "Valider le code"}
            </button>
            {wait > 0 ? (
              <p className="text-libelle-s text-encre-600">
                Renvoyer le code dans 0:{String(wait).padStart(2, "0")}
              </p>
            ) : (
              <button type="button" onClick={resend} className="text-libelle-s text-tampon-500">
                Renvoyer le code
              </button>
            )}
          </>
        }
      >
        <p className="text-corps-m text-encre-600">
          Saisis le code à 6 chiffres envoyé à <span className="text-encre-900">{email.data}</span>.
        </p>
        <div className="flex justify-between gap-2" role="group" aria-label="Code de vérification">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                inputs.current[i] = el;
              }}
              value={d}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && !d && i > 0) inputs.current[i - 1]?.focus();
              }}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              maxLength={6}
              aria-label={`Chiffre ${i + 1}`}
              aria-invalid={!!error}
              className={cn(
                "h-[62px] w-full min-w-0 rounded-[14px] border-[1.5px] bg-white text-center font-affiche text-[32px] font-extrabold text-encre-900 outline-none focus:border-2 focus:border-tampon-500",
                error ? "border-erreur" : "border-bordure",
              )}
            />
          ))}
        </div>
        {error && <p className="text-corps-s text-erreur">{error}</p>}
        {info && <p className="text-corps-s text-encre-600">{info}</p>}
        <Link href="/inscription" className="text-libelle-m text-tampon-500">
          Modifier l’adresse
        </Link>
      </AuthBody>
    </form>
  );
}

// ─────────────────────────────────────────────────────────────
// 04 Mot de passe oublié, et choix du nouveau mot de passe
// ─────────────────────────────────────────────────────────────

export function ForgotPasswordForm() {
  const [error, setError] = useState<string | undefined>();
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = emailSchema.safeParse(new FormData(event.currentTarget).get("email"));
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setError(undefined);
    setPending(true);
    const res = await authClient.requestPasswordReset({ email: parsed.data, redirectTo: "/mot-de-passe/nouveau" });
    setPending(false);
    if (res.error?.status === 429) {
      setError("Trop de demandes. Réessaie dans quelques minutes.");
      return;
    }
    // Même message que le compte existe ou non, pour ne rien révéler.
    setSent(true);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col">
      <AuthBody
        actions={
          sent ? (
            <Link href="/connexion" className={cn(button.base, button.primary, button.l)}>
              Retour à la connexion
            </Link>
          ) : (
            <button type="submit" disabled={pending} className={cn(button.base, button.primary, button.l)}>
              {pending ? "Envoi…" : "Envoyer le lien"}
            </button>
          )
        }
      >
        <p className="text-corps-l text-encre-600">
          Indique l’adresse de ton compte. Tu recevras un lien valable 1 heure pour choisir un nouveau mot de passe.
        </p>
        {sent ? (
          <p role="status" className="flex gap-3 rounded-[14px] bg-succes-fond p-4 text-corps-m text-succes">
            <Mail className="mt-0.5 size-5 shrink-0" />
            Si un compte existe avec cette adresse, le lien vient de partir. Pense à regarder dans les indésirables.
          </p>
        ) : (
          <Field label="Adresse e-mail" name="email" type="email" autoComplete="email" inputMode="email" maxLength={254} error={error} />
        )}
      </AuthBody>
    </form>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = passwordSchema.safeParse(new FormData(event.currentTarget).get("password"));
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    if (!token) return;
    setError(undefined);
    setPending(true);
    const res = await authClient.resetPassword({ newPassword: parsed.data, token });
    setPending(false);
    if (res.error) {
      setFormError("Ce lien a expiré ou a déjà servi. Demande un nouveau lien.");
      return;
    }
    router.replace("/connexion?reinitialise=1");
  }

  if (!token) {
    return (
      <AuthBody actions={<Link href="/mot-de-passe" className={cn(button.base, button.primary, button.l)}>Demander un lien</Link>}>
        <FormAlert>Ce lien a expiré ou n’est pas valide.</FormAlert>
      </AuthBody>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col">
      <AuthBody
        actions={
          <button type="submit" disabled={pending} className={cn(button.base, button.primary, button.l)}>
            {pending ? "Enregistrement…" : "Enregistrer"}
          </button>
        }
      >
        {formError && <FormAlert>{formError}</FormAlert>}
        <Field
          label="Nouveau mot de passe"
          name="password"
          type="password"
          autoComplete="new-password"
          maxLength={128}
          error={error}
          help="8 caractères minimum, dont un chiffre."
        />
      </AuthBody>
    </form>
  );
}
