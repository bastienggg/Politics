import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const inputClass =
  "h-10 w-full rounded-carte border border-bordure bg-white px-3 text-corps-m outline-none focus-visible:border-tampon-500 aria-invalid:border-erreur";

export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("flex flex-col gap-4 rounded-panneau bg-white p-6", className)} {...props} />;
}

export function Field({
  label,
  error,
  children,
  className,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-libelle-s text-encre-600">{label}</span>
      {children}
      {error && <span className="text-corps-s text-erreur">{error}</span>}
    </label>
  );
}

export function PrimaryButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      className={cn(
        "h-10 rounded-carte bg-tampon-500 px-4 text-libelle-m text-white hover:bg-tampon-700 disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}

export function DangerButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      className={cn(
        "h-10 rounded-carte bg-erreur px-4 text-libelle-m text-white hover:opacity-90 disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}

export function Feedback({ state }: { state: { ok?: boolean; message?: string } }) {
  if (!state.message) return null;
  return (
    <p
      role="status"
      className={cn(
        "rounded-carte p-3 text-corps-s",
        state.ok ? "bg-tampon-100 text-tampon-700" : "bg-erreur-fond text-erreur",
      )}
    >
      {state.message}
    </p>
  );
}
