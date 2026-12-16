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
mkdir -p "$HOME/backups"
if docker compose ps --status running db | grep -q db; then
  docker compose exec -T db pg_dump -U politics politics | gzip > "$HOME/backups/politics_$(date +%F_%H%M).sql.gz"
  ls -1t "$HOME"/backups/politics_*.sql.gz | tail -n +15 | xargs -r rm --
fi

echo "→ Build et redémarrage (les migrations passent avant l'app)"
docker compose up -d --build --remove-orphans

echo "→ Cartes : ajout des personnalités manquantes (les existantes ne sont pas touchées)"
docker compose run --rm migrate npm run -s db:seed

echo "→ Nettoyage des anciennes images"
docker image prune -f >/dev/null

echo "→ État"
docker compose ps
