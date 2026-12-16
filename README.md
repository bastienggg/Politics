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
npm run db:up               # Postgres sur le port 5433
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

## Organisation

- `prisma/schema.prisma` : comptes, personnalités, collection, boosters, jetons, marché, missions, notifications
- `src/lib/game/config.ts` : règles du jeu (raretés 60/28/10/2 %, booster toutes les 3 h, frais de marché 5 %…)
- `src/lib/auth.ts` : configuration Better Auth, bonus de bienvenue (200 jetons et un booster)
- `src/lib/session.ts` : `getSession`, `requireUser`, `requireOnboardedUser`
- `src/proxy.ts` : redirection vers `/connexion` sans cookie de session

Toute la logique qui touche aux jetons, aux tirages et au marché s'exécute côté serveur, dans des transactions Prisma.
