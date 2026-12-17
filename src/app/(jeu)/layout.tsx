import { BottomNav } from "@/components/game/bottom-nav";
import { ServiceWorkerRegister } from "@/components/social/sw-register";
import { requireOnboardedUser } from "@/lib/session";

// Écrans de jeu : données du joueur, rendus à chaque requête.
export const instant = false;

export default async function JeuLayout({ children }: LayoutProps<"/">) {
  await requireOnboardedUser();
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col overflow-x-clip bg-papier pb-[100px]">
      {children}
      <BottomNav />
      <ServiceWorkerRegister />
    </div>
  );
}
