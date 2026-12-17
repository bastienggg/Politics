import { requireOnboardedUser } from "@/lib/session";

// Écran « Achat réussi » : plein écran sur la scène sombre, sans onglets.
export const instant = false;

export default async function AchatLayout({ children }: LayoutProps<"/achat">) {
  await requireOnboardedUser();
  return (
    // Plein écran sombre sur toute la largeur ; le contenu reste une colonne centrée.
    <div className="min-h-dvh bg-scene text-white">
      <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col md:max-w-[520px]">
        {children}
      </div>
    </div>
  );
}
