#!/usr/bin/env bash
# Применяет текущие файлы проекта на сервере. Запускается пользователем deploy
# из GitHub Actions (или вручную): bash infra/server/deploy.sh [--init]
#   --init  первичная загрузка: роли и права, данные из seed. Выполняется автоматически при первом запуске
#           (пока нет файла .initialized); принудительно повторять не нужно: seed перезапишет услуги.
set -euo pipefail
cd "$(dirname "$0")/../.."
[ -f .env ] || { echo "Нет .env — сначала infra/server/setup.sh"; exit 1; }
INIT=0
[ "${1:-}" = "--init" ] && INIT=1
# Первый запуск на новом сервере выполняет первичную загрузку сам (признак: файл .initialized)
[ -f .initialized ] || INIT=1

docker compose up -d --build --remove-orphans
# Caddyfile подключён как отдельный файл: после замены файла при выкладке контейнер видит старую копию.
# Если настройки изменились — пересоздаём только Caddy (перерыв 1–2 секунды), иначе ничего не делаем.
CF=infra/Caddyfile; if grep -qE "^COMPOSE_FILE=.*prod" .env; then CF=infra/Caddyfile.prod; fi
if ! docker compose exec -T caddy cat /etc/caddy/Caddyfile </dev/null 2>/dev/null | cmp -s - "$CF"; then
  echo "Настройки Caddy изменились — перезапуск Caddy"
  docker compose up -d --force-recreate --no-deps caddy
fi

wait_for() { # имя, команда
  for _ in $(seq 1 60); do
    if eval "$2" >/dev/null 2>&1; then echo "OK: $1"; return 0; fi
    sleep 3
  done
  echo "НЕ ЗАПУСТИЛСЯ: $1"; docker compose logs --tail=60 "$3"; exit 1
}
wait_for "cms" "docker compose exec -T cms node -e \"fetch('http://localhost:8055/server/ping').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))\"" cms

run_cms() { docker compose exec -T -e PUBLIC_URL=http://localhost:8055 cms node "scripts/$1"; }
run_cms apply-schema.mjs
# права обновляются при каждом развёртывании: новые разделы CMS сразу доступны сайту на чтение
run_cms apply-access.mjs
if [ "$INIT" -eq 1 ]; then
  run_cms seed.mjs
  touch .initialized
fi
# Сайт проверяем после первичной загрузки: до неё у читателя сайта ещё нет прав и CMS отвечает 401
wait_for "site" "docker compose exec -T site node -e \"fetch('http://localhost:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))\"" site
docker image prune -f >/dev/null
# Ночная резервная копия: 00:00 UTC = 03:00 МСК (строка в crontab пользователя deploy, без повторов)
CRON_LINE="0 0 * * * $(pwd)/infra/server/backup.sh >> $(pwd)/backups/backup.log 2>&1"
mkdir -p backups && chmod 700 backups
if command -v crontab >/dev/null; then
  { crontab -l 2>/dev/null | grep -v 'infra/server/backup.sh' || true; echo "$CRON_LINE"; } | crontab -
  echo "OK: ночная копия в crontab"
else
  echo "ВНИМАНИЕ: нет crontab — ночная копия не настроена"
fi
echo "Развёртывание завершено: $(date -Is)"
docker compose ps
