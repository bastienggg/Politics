"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { fieldErrors, safeRedirectPath, signInSchema } from "@/lib/validation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const parsed = signInSchema.safeParse(data);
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
        setFormError("Ton adresse n’est pas encore vérifiée. Saisis le code reçu par e-mail.");
      } else if (error.status === 429) {
        setFormError("Trop de tentatives. Réessaie dans une minute.");
      } else if (error.code === "BANNED_USER") {
        setFormError("Ce compte a été suspendu.");
      } else {
        setFormError(
          "L’e-mail ou le mot de passe ne correspond à aucun compte. Vérifie ta saisie ou réinitialise ton mot de passe.",
        );
      }
      return;
    }
    router.replace(safeRedirectPath(params.get("next"), "/"));
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {formError && (
        <p role="alert" className="rounded-carte bg-erreur-fond p-4 text-corps-m text-erreur">
          {formError}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="email" className="text-libelle-s">Adresse e-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          maxLength={254}
          required
          aria-invalid={!!errors.email}
          className="h-12 rounded-carte bg-white px-4 text-corps-l"
        />
        {errors.email && <p className="text-corps-s text-erreur">{errors.email}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="password" className="text-libelle-s">Mot de passe</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          maxLength={128}
          required
          aria-invalid={!!errors.password}
          className="h-12 rounded-carte bg-white px-4 text-corps-l"
        />
        {errors.password && <p className="text-corps-s text-erreur">{errors.password}</p>}
      </div>

      <Link href="/mot-de-passe" className="text-libelle-s text-tampon-500">
        Mot de passe oublié ?
      </Link>

      <button
        type="submit"
        disabled={pending}
        className="h-13 rounded-carte bg-tampon-500 text-libelle-l text-white transition hover:bg-tampon-700 disabled:opacity-60"
      >
        {pending ? "Connexion…" : "Se connecter"}
      </button>

      <p className="text-center text-libelle-s text-tampon-500">
        Pas encore de compte ? <Link href="/inscription" className="underline-offset-2 hover:underline">S’inscrire</Link>
      </p>
    </form>
  );
}
