import { BackHeader } from "@/components/game/chrome";
import { cn } from "@/lib/utils";

/** Écran de compte : en-tête retour, contenu, actions collées en bas. */
export function AuthScreen({
  title,
  back,
  children,
  className,
}: {
  title: string;
  back?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-papier">
      {back ? (
        <BackHeader title={title} href={back} />
      ) : (
        <h1 className="px-6 pt-6 pb-2 text-center text-titre-s text-encre-900">{title}</h1>
      )}
      <div className={cn("flex flex-1 flex-col", className)}>{children}</div>
    </main>
  );
}

/** Corps d'un formulaire de compte : champs en haut, actions en bas. */
export function AuthBody({ children, actions }: { children: React.ReactNode; actions: React.ReactNode }) {
  return (
    <>
      <div className="flex flex-1 flex-col gap-5 px-6 pt-3 pb-6">{children}</div>
      <div className="flex flex-col items-center gap-3 px-6 pt-3" style={{ paddingBottom: "max(34px, env(safe-area-inset-bottom))" }}>
        {actions}
      </div>
    </>
  );
}
