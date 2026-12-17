import { requireOnboardedUser } from "@/lib/session";

// Écran « Achat réussi » : plein écran sur la scène sombre, sans onglets.
export const instant = false;

export default async function AchatLayout({ children }: LayoutProps<"/achat">) {
  await requireOnboardedUser();
  return <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-scene text-white">{children}</div>;
}
