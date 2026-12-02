#!/usr/bin/env bash
# Запускается на тестовом сервере из workflow cms-articles: копирует контент и картинки в контейнер CMS и пишет их в базу.
# SCRIPT — скрипт записи (articles-publish, services-publish, services-prices, calc-publish) (по умолчанию статьи), PAGE_PREFIX — раздел сайта для проверки страниц.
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
# CHECK_PATHS — произвольные адреса для проверки, CHECK_TEXT — текст, который должен быть на странице
for p in ${CHECK_PATHS:-}; do
  body=$(curl -s -w "\n%{http_code}" "http://localhost$p")
  printf "%s: %s" "$p" "$(tail -n1 <<<"$body")"
  [ -n "${CHECK_TEXT:-}" ] && printf ", «%s» найдено: %s" "$CHECK_TEXT" "$(grep -c "$CHECK_TEXT" <<<"$body" || true)"
  echo
done
# ошибки сайта при обращении к CMS за последние минуты (только чтение журнала)
if [ -n "${CHECK_PATHS:-}" ]; then
  docker compose logs --since 3m site </dev/null 2>&1 | grep -a "CMS" | tail -n 5 || true
  page=$(curl -s "http://localhost${CHECK_PATHS%% *}")
  echo "размер страницы: ${#page}; заглушка «цены не внесены»: $(grep -ac "ещё не внесены" <<<"$page" || true)"
  grep -ao "<title>[^<]*</title>\|<h1[^>]*>[^<]*\|Выберите[^<]*\|Расчёт предварительный[^<]\{0,40\}" <<<"$page" | head -n 6 || true
  # что видит сайт своим токеном чтения (токен не выводится)
  for c in calc_scenarios calc_questions calc_rules calc_price_items calc_settings; do
    docker compose exec -T site node -e "fetch(process.env.DIRECTUS_URL+'/items/$c?limit=2&fields=id',{headers:{authorization:'Bearer '+process.env.DIRECTUS_TOKEN}}).then(async r=>console.log('$c', r.status, (await r.text()).slice(0,120)))" </dev/null || true
  done
fi
rm -rf /tmp/cms-content
