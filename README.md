# Politics

Jeu de cartes à collectionner : les figures politiques françaises, booster après booster.
Maquettes : Figma « polictic's ».

## Stack

- Next.js 16 (App Router, Cache Components, Turbopack) et TypeScript
- Postgres 17 (Docker) et Prisma 7 (client dans `src/generated/prisma`)
- Better Auth : e-mail et mot de passe, code à 6 chiffres, réinitialisation par lien, Google et Apple en option
- Resend pour les e-mails (sans clé, les e-mails s'affichent dans la console)
- Tailwind CSS 4 et shadcn/ui, avec les tokens du Figma dans `src/app/globals.css`

## Démarrer

```bash
cp .env.example .env        # puis générer BETTER_AUTH_SECRET
npm install
npm run db:up               # Postgres de dev sur le port 5433 (docker-compose.dev.yml)
npm run db:migrate
npm run dev
```

## Scripts

| Script | Rôle |
| --- | --- |
| `npm run dev` | Serveur de dev sur http://localhost:3000 |
| `npm run build` | Build de production |
| `npm run typecheck` | Types des routes et TypeScript |
| `npm run db:up` / `db:down` | Démarre ou arrête Postgres |
| `npm run db:migrate` | Crée et applique une migration |
| `npm run db:studio` | Explorer la base |
| `npm run admin:create -- email` | Crée un administrateur ou promeut un compte |
| `npm run db:seed` | Ajoute les cartes manquantes : figures, députés, maires (`-- --update` rafraîchit aussi les existantes, sauf la rareté) |
| `npm run seed:fetch` | Régénère `prisma/seed/personalities.json` et `public/cartes/` depuis Wikipédia, Wikidata et Commons |
| `npm run seed:fetch-elus` | Régénère `deputes.json` et `maires.json` (Assemblée nationale, Répertoire national des élus, Wikidata) : numéros et raretés déjà attribués sont gardés |
| `npm run seed:rarities` | Recalcule les raretés selon la notoriété (visites et langues de Wikipédia) et écrit le SQL à mettre dans une migration |
| `npm run deploy` | Déploie `main` sur le VPS |

## Tests

La base de dev doit tourner (`npm run db:up`). Les tests utilisent leurs propres bases
(`politics_test`, `politics_e2e`, à créer une fois) et n'envoient ni e-mail ni notification.

```bash
docker exec politics-db psql -U politics -d politics -c "CREATE DATABASE politics_test OWNER politics;" -c "CREATE DATABASE politics_e2e OWNER politics;"
npx playwright install chromium   # une fois
```

| Commande | Contenu |
| --- | --- |
| `npm run test:unit` | Fonctions pures : validation, redirections, filtres, règles du jeu, commission |
| `npm run test:integration` | Moteur du jeu sur une vraie base : boosters, vente rapide, bonus, marché (y compris achats simultanés), amis, vitrine |
| `npm test` | Les deux précédents |
| `npm run test:e2e` | Parcours complets dans Chromium (format téléphone) : inscription avec code, ouverture d'un booster, filtres, vente et achat au marché, amis et vitrine, redirection sûre |

## Organisation

- `prisma/schema.prisma` : comptes, personnalités, collection, boosters, jetons, marché, missions, notifications
- `src/lib/game/config.ts` : règles du jeu (raretés 60/28/10/2 %, 5 boosters toutes les 2 h, frais de marché 5 %…)
- `src/lib/game/draw.ts` : tirage des cartes selon le type de booster (classique, pays, Assemblée, Mairies)
- `src/lib/game/wishlist.ts` : cartes recherchées et alertes quand elles arrivent au marché
- `src/lib/game/news.ts` : annonce de nouveautés, montrée une fois par joueur (changer `id`, date et texte à chaque mise à jour)
- `src/lib/auth.ts` : configuration Better Auth, bonus de bienvenue (200 jetons et un booster)
- `src/lib/session.ts` : `getSession`, `requireUser`, `requireOnboardedUser`
- `src/proxy.ts` : redirection vers `/connexion` sans cookie de session

Toute la logique qui touche aux jetons, aux tirages et au marché s'exécute côté serveur, dans des transactions Prisma.

## Cartes

La liste des personnalités (nom, bord, époque) est dans `prisma/seed/catalogue.ts`. Le reste vient de Wikipédia et Wikidata : biographie (résumé de l'article, licence CC BY-SA, lien vers la source), dates, fonctions occupées, photo de Wikimedia Commons avec son auteur et sa licence. Les photos sont copiées en WebP dans `public/cartes/`.

La rareté suit des quotas (8 légendaires, 16 épiques, 36 rares, 60 communes). Une partie est choisie à la main (`FORCED_RARITY`), le reste dépend du nombre de Wikipédias qui ont un article sur la personnalité. Tout se modifie ensuite dans l'admin.

Le déploiement lance `db:seed` : les nouvelles personnalités du catalogue sont ajoutées, les cartes existantes ne sont jamais modifiées.

## Branches

| Branche | Rôle |
| --- | --- |
| `main` | Production : ce qui est sur politics.bastienguitard.fr. On n'y commite jamais directement. |
| `develop` | Intégration : les fonctionnalités terminées y sont fusionnées. |
| `feature/<nom>` | Une fonctionnalité, partie de `develop`, fusionnée avec `--no-ff`. |
| `fix/<nom>` | Correctif, même principe. `hotfix/<nom>` part de `main` pour une urgence en prod. |

Mise en production : fusionner `develop` dans `main`, pousser, puis `npm run deploy`.

```bash
git checkout main && git merge --no-ff develop && git push && npm run deploy
```

Messages de commit au format `type(portée): résumé` (`feat`, `fix`, `chore`, `refactor`, `docs`).

## Production

L'app tourne sur le VPS dans `/opt/apps/politics`, derrière Caddy (HTTPS automatique).

- `docker-compose.yml` lance trois services : `politics` (Next.js standalone, système de fichiers en lecture seule, sans privilèges), `migrate` (applique les migrations Prisma avant chaque démarrage) et `db` (Postgres 17 sur un réseau interne, jamais exposé).
- Les secrets sont dans `/opt/apps/politics/.env` sur le VPS (jamais versionné) : `DB_PASSWORD`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `RESEND_API_KEY`, `EMAIL_FROM`.
- `scripts/deploy.sh` récupère `main`, sauvegarde la base dans `~/backups` (15 dernières gardées), reconstruit et redémarre.

Créer le compte administrateur sur le VPS :

```bash
cd /opt/apps/politics && docker compose run --rm migrate npx tsx scripts/create-admin.ts ton@email.fr
```

## Sécurité

- Toutes les entrées utilisateur sont validées côté serveur avec Zod (`src/lib/validation.ts`, `src/lib/admin/schemas.ts`), y compris les requêtes d'authentification.
- Limitation des tentatives sur la connexion, l'inscription, les codes et la réinitialisation.
- En-têtes CSP, HSTS, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` (`next.config.ts`).
- Espace admin : rôle vérifié dans chaque page et chaque action serveur ; un non-admin reçoit une 404.
- Cookies de session sécurisés en HTTPS, sessions révoquées après une suspension ou un changement de mot de passe.
