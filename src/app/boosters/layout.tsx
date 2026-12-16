import { requireOnboardedUser } from "@/lib/session";

// Ouverture et révélation : plein écran sur la scène sombre, sans onglets.
export const instant = false;

export default async function OuvertureLayout({ children }: LayoutProps<"/boosters">) {
  await requireOnboardedUser();
  return <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-scene text-white">{children}</div>;
}
