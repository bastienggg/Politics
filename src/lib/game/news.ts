/**
 * Annonce de nouveautés, montrée une seule fois à chaque joueur. Pour une
 * prochaine mise à jour : changer `id`, la date et le texte. Les comptes créés
 * après la date ne la voient pas : pour eux, rien n'est nouveau.
 */
export const NEWS = {
  id: "2026-12-elus-et-pays",
  publishedAt: new Date("2026-12-28T18:11:00+01:00"),
  title: "Du nouveau dans l’hémicycle",
  text: [
    "Tous les députés en exercice et les maires des grandes villes entrent dans le jeu, et plus une personnalité est connue, plus sa carte est rare.",
    "Choisis ton booster (par pays, Assemblée ou Mairies), puis glisse sur le côté pour le déchirer.",
    "Ajoute aussi les cartes qui te manquent à ta wishlist : on te prévient dès qu’elles arrivent au marché.",
  ],
};

export function shouldShowNews(user: { seenNews: string | null; createdAt: Date }) {
  return user.seenNews !== NEWS.id && user.createdAt < NEWS.publishedAt;
}
