#!/usr/bin/env bash
# Запускается на тестовом сервере из workflow cms-articles: копирует контент и картинки в контейнер CMS и пишет их в базу.
# SCRIPT — скрипт записи (по умолчанию статьи), PAGE_PREFIX — раздел сайта для проверки страниц.
set -euo pipefail
cd /opt/quality
docker compose exec -T cms rm -rf /app/content </dev/null
docker compose cp /tmp/cms-content/. cms:/app/content </dev/null
SCRIPT="${SCRIPT:-articles-publish.mjs}"
docker compose cp "/tmp/cms-content/$SCRIPT" "cms:/app/scripts/$SCRIPT" </dev/null
docker compose exec -T -e PUBLIC_URL=http://localhost:8055 cms node "scripts/$SCRIPT" "content/$CONTENT_FILE" </dev/null
sleep 65
for s in $SLUGS; do
  printf "%s: " "$s"
  curl -s -o /dev/null -w "%{http_code}\n" "http://localhost/${PAGE_PREFIX:-articles}/$s"
done
rm -rf /tmp/cms-content
