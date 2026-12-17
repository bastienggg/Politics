import Link from "next/link";
import { button, Logo } from "@/components/game/chrome";
import { cn } from "@/lib/utils";

/** Page introuvable, aux couleurs du jeu. */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center justify-center gap-4 bg-papier px-6 text-center">
      <Logo />
      <p className="font-affiche text-affiche-xl text-tampon-500">404</p>
      <h1 className="text-titre-l text-encre-900">Cette page n’existe pas</h1>
      <p className="text-corps-l text-encre-600">Le lien est peut-être ancien, ou la carte a quitté le marché.</p>
      <Link href="/boosters" className={cn(button.base, button.primary, button.l, "mt-2")}>
        Retour au jeu
      </Link>
    </main>
  );
}
