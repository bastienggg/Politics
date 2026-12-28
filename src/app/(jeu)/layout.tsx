import { BottomNav, SideNav } from "@/components/game/bottom-nav";
import { ServiceWorkerRegister } from "@/components/social/sw-register";
import { NewsModal } from "@/components/game/news-modal";
import { NEWS, shouldShowNews } from "@/lib/game/news";
import { getPlayer } from "@/lib/game/player";

// Écrans de jeu : données du joueur, rendus à chaque requête.
export const instant = false;

/**
 * Téléphone : colonne de 430 px et barre d'onglets en bas.
 * Tablette : colonne plus large. Ordinateur : navigation latérale et pages
 * sur deux colonnes quand le contenu s'y prête.
 */
export default async function JeuLayout({ children }: LayoutProps<"/">) {
  const user = await getPlayer();
  return (
    <div className="min-h-dvh bg-papier lg:pl-[248px]">
      <SideNav unread={user.unread} />
      <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col overflow-x-clip pb-[100px] md:max-w-[720px] md:px-4 lg:max-w-[1180px] lg:px-3 lg:pt-4 lg:pb-12">
        {children}
      </div>
      <BottomNav />
      <ServiceWorkerRegister />
      {shouldShowNews(user) && <NewsModal id={NEWS.id} title={NEWS.title} text={NEWS.text} />}
    </div>
  );
}
