#!/usr/bin/env bash
set -Eeuo pipefail
cd /opt/ijoy
umask 077
compose() { docker compose --env-file .env.docker "$@"; }

compose build app
mkdir -p backups/storefront
backup=$(mktemp 'backups/storefront/before-neo-2026-12-06.XXXXXXXX')
compose exec -T postgres sh -ec 'exec pg_dump -Fc -U "$POSTGRES_USER" -d "$POSTGRES_DB" -t "\"Product\"" -t "\"ProductVariant\"" -t "\"Article\""' </dev/null > "$backup"
test -s "$backup"
compose exec -T postgres pg_restore -l < "$backup" > /dev/null
echo "Резервная копия: $backup"
compose exec -T postgres sh -ec 'exec psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < scripts/storefront-neo-2026-12-06.sql
compose up -d --no-deps --wait --wait-timeout 120 app
compose exec -T app node --input-type=module < scripts/verify-neo-storefront.mjs
