#!/usr/bin/env bash
# Резервная копия рабочего сайта: база CMS (pg_dump) и загруженные файлы — в /opt/quality/backups.
# Хранятся последние KEEP копий (по умолчанию 14). Запускается каждую ночь по cron (ставит deploy.sh)
# или вручную: bash infra/server/backup.sh
set -euo pipefail
umask 077
cd "$(dirname "$0")/../.."
KEEP="${KEEP:-14}"
set -a && . ./.env && set +a
mkdir -p backups
name="kveliti-$(date -u +%Y-%m-%d-%H%M)"
dir="backups/$name"
mkdir -p "$dir"
docker compose exec -T postgres pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc </dev/null >"$dir/db.dump"
docker compose exec -T cms tar -C /app/uploads -cf - . </dev/null >"$dir/uploads.tar"
# проверка: копия базы читается, архив файлов открывается
tables=$(docker compose exec -T postgres pg_restore -l </dev/null <"$dir/db.dump" | grep -c "TABLE DATA")
files=$(tar -tf "$dir/uploads.tar" | grep -vc '/$' || true)
[ "$tables" -gt 0 ] || { echo "ОШИБКА: пустая копия базы"; rm -rf "$dir"; exit 1; }
tar -C backups -czf "backups/$name.tar.gz" "$name"
rm -rf "$dir"
(cd backups && sha256sum "$name.tar.gz" >"$name.tar.gz.sha256")
# старые копии — прочь, остаются последние KEEP
ls -1t backups/kveliti-*.tar.gz | tail -n +$((KEEP + 1)) | while read -r f; do rm -f "$f" "$f.sha256"; done
echo "$(date -Is) OK $name.tar.gz: таблиц $tables, файлов $files, $(du -h "backups/$name.tar.gz" | cut -f1)"
