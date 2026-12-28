"use client";

import { useId, useState } from "react";
import { Check, Eye, EyeOff, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/** Champ de formulaire (composant Figma « Champ » : vide, rempli, focus, erreur). */
export function Field({
  label,
  name,
  type = "text",
  error,
  help,
  helpTone = "neutral",
  className,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "className"> & {
  label: string;
  name: string;
  error?: string;
  help?: string;
  helpTone?: "neutral" | "success";
  className?: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  const message = error ?? help;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-libelle-s text-encre-900">
        {label}
      </label>
      <div
        className={cn(
          "flex h-[52px] items-center gap-2 rounded-[14px] border-[1.5px] bg-white px-4 transition",
          "focus-within:border-2 focus-within:border-tampon-500",
          error ? "border-2 border-erreur focus-within:border-erreur" : "border-bordure",
        )}
      >
        <input
          id={id}
          name={name}
          type={isPassword && visible ? "text" : type}
          aria-invalid={!!error}
          aria-describedby={message ? `${id}-aide` : undefined}
          className="min-w-0 flex-1 bg-transparent text-corps-l text-encre-900 outline-none placeholder:text-encre-400"
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            className="-mr-3 flex size-11 shrink-0 items-center justify-center text-encre-900"
          >
            {visible ? <Eye className="size-5" /> : <EyeOff className="size-5" />}
          </button>
        )}
      </div>
      {message && (
        <p
          id={`${id}-aide`}
          className={cn("text-corps-s", error ? "text-erreur" : helpTone === "success" ? "text-succes" : "text-encre-600")}
        >
          {message}
        </p>
      )}
    </div>
  );
}

/** Case à cocher ronde du Figma (« J’ai 15 ans ou plus »). */
export function Checkbox({
  name,
  children,
  error,
}: {
  name: string;
  children: React.ReactNode;
  error?: string;
}) {
  const [checked, setChecked] = useState(false);
  return (
    <div className="flex flex-col gap-1">
      <label className="flex cursor-pointer items-start gap-3 text-corps-m text-encre-900">
        <input
          type="checkbox"
          name={name}
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          className="peer sr-only"
          aria-invalid={!!error}
        />
        <span
          aria-hidden
          className={cn(
            "mt-px flex size-6 shrink-0 items-center justify-center rounded-[7px] border-[1.5px] transition peer-focus-visible:ring-2 peer-focus-visible:ring-tampon-500/50",
            checked ? "border-tampon-500 bg-tampon-500 text-white" : error ? "border-erreur bg-white" : "border-bordure bg-white",
          )}
        >
          {checked && <Check className="size-4" strokeWidth={3} />}
        </span>
        <span>{children}</span>
      </label>
      {error && <p className="pl-9 text-corps-s text-erreur">{error}</p>}
    </div>
  );
}

/** Bandeau d'erreur (écran « Connexion, erreur »). */
export function FormAlert({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="flex gap-3 rounded-[14px] bg-erreur-fond p-4 text-corps-m text-erreur">
      <TriangleAlert className="mt-0.5 size-5 shrink-0" />
      <p>{children}</p>
    </div>
  );
}

export function Divider() {
  return (
    <div className="flex items-center gap-3 text-corps-s text-encre-600">
      <span className="h-px flex-1 bg-bordure" />
      ou
      <span className="h-px flex-1 bg-bordure" />
    </div>
  );
}
