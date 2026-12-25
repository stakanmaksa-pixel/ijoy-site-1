#!/usr/bin/env bash
# Run from the same commit as the storefront, via git show <sha>:scripts/apple-tv-catalog.sh.
(
set -Eeuo pipefail
umask 077
cd /opt/ijoy
sha=${1:-}
mode=${2:---check}
[[ $sha =~ ^[0-9a-f]{40}$ && $(git rev-parse refs/remotes/origin/main) == "$sha" ]]
[[ $mode == --apply || $mode == --check ]]
exec 9<.
flock -n 9 || { echo "Another release is running"; exit 1; }
db() { docker compose --env-file .env.docker exec -T postgres "$@"; }
sql() { git show "$sha:scripts/apple-tv-2026.sql"; }
run() { db sh -ec 'psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'; }
[[ $(sql | tail -n 1) == 'COMMIT;' ]]
sql | sed '$s/^COMMIT;$/ROLLBACK;/' | run
echo "Apple TV dry run passed"
if [[ $mode == --apply ]]; then
  cid=$(docker compose --env-file .env.docker ps -q app)
  [[ $(docker inspect -f '{{.State.Health.Status}}' "$cid") == healthy ]]
  [[ $(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$cid") == "$sha" ]]
  folder=/opt/ijoy/backups/catalog
  mkdir -p "$folder"
  backup=$(mktemp "$folder/apple-tv-2026.dump.XXXXXXXXXX")
  db sh -ec 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -t "\"Category\"" -t "\"Product\"" -t "\"ProductVariant\""' < /dev/null > "$backup"
  test -s "$backup"
  db pg_restore -l < "$backup" > /dev/null
  echo "Catalog backup: $backup"
  sql | run
  echo "APPLE_TV_OK $sha"
fi
)
