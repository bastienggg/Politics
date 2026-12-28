#!/usr/bin/env bash
# Déploie la dernière version de la branche main. À lancer sur le VPS :
#   /opt/apps/politics/scripts/deploy.sh
# ou depuis ton Mac : npm run deploy
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_DIR"

echo "→ Mise à jour du code (main)"
git fetch --quiet origin main
git checkout --quiet main
git pull --quiet --ff-only origin main
echo "  $(git log -1 --format='%h %s')"

echo "→ Sauvegarde de la base avant migration"
# Les sauvegardes contiennent les comptes : lisibles par ce seul utilisateur.
OLD_UMASK="$(umask)"; umask 077
mkdir -p "$HOME/backups"
chmod 700 "$HOME/backups"
find "$HOME/backups" -name "politics_*.sql.gz" -exec chmod 600 {} +
if docker compose ps --status running db | grep -q db; then
  docker compose exec -T db pg_dump -U politics politics | gzip > "$HOME/backups/politics_$(date +%F_%H%M).sql.gz"
  ls -1t "$HOME"/backups/politics_*.sql.gz | tail -n +15 | xargs -r rm --
fi

umask "$OLD_UMASK"

echo "→ Build et migrations (l'ancienne version reste en ligne pendant ce temps)"
docker compose build
docker compose run --rm migrate

echo "→ Cartes : ajout des personnalités manquantes (les existantes ne sont pas touchées)"
docker compose run --rm migrate npm run -s db:seed

echo "→ Démarrage de la nouvelle version"
docker compose up -d --remove-orphans

echo "→ Nettoyage des anciennes images"
docker image prune -f >/dev/null

echo "→ État"
docker compose ps
