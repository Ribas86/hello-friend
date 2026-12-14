#!/usr/bin/env bash
# Проверка безопасности рабочего сервера. Только чтение. Запуск: ssh deploy@сервер 'bash -s' < infra/audit/server.sh
{ # весь скрипт читается целиком до выполнения: команды docker не «съедят» остаток из stdin
cd /opt/quality || exit 1
sql() { docker compose exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At' <<<"$1" 2>&1 | tail -n 12; }
echo "== система"; . /etc/os-release; echo "$PRETTY_NAME, ядро $(uname -r), $(uptime -p)"; df -h / | tail -1; free -h | sed -n 2p
echo "== обновления"
echo "обновлений безопасности: $(apt list --upgradable 2>/dev/null | grep -c -- -security)"
echo "всего обновлений: $(apt list --upgradable 2>/dev/null | tail -n +2 | wc -l)"
[ -f /var/run/reboot-required ] && echo "нужна перезагрузка" || echo "перезагрузка не требуется"
echo "unattended-upgrades: $(systemctl is-enabled unattended-upgrades 2>/dev/null || echo нет)"
echo "== слушающие порты"; ss -tlnH | awk '{print $4}' | sort -u | tr '\n' ' '; echo
echo "== брандмауэр"; sudo -n ufw status 2>/dev/null || echo "ufw: нет прав на просмотр или не установлен"
echo "fail2ban: $(systemctl is-active fail2ban 2>/dev/null || echo нет)"
echo "== SSH"; cat /etc/ssh/sshd_config.d/*.conf 2>/dev/null | grep -vE '^\s*(#|$)'; grep -hE '^(PermitRootLogin|PasswordAuthentication|Port) ' /etc/ssh/sshd_config 2>/dev/null
echo "неудачных попыток входа SSH за сутки: $(journalctl -u ssh --since '24 hours ago' 2>/dev/null | grep -cE 'Invalid user|Failed|preauth')"
echo "== контейнеры"; docker compose ps --format '{{.Service}} | {{.Image}} | {{.Status}} | {{.Ports}}'
echo "== версии"
docker compose exec -T cms sh -c 'node -p "require(\"/directus/package.json\").version" 2>/dev/null || cat package.json | grep -m1 "\"directus\""' 2>&1 | tail -1 | sed 's/^/directus: /'
docker compose exec -T postgres postgres --version
docker compose exec -T caddy caddy version | cut -c1-30
echo "== .env: права файла и имена переменных (без значений)"
stat -c '%a %U' .env; grep -vE '^\s*(#|$)' .env | cut -d= -f1 | tr '\n' ' '; echo
echo "== права папок"; stat -c '%a %U %n' backups /opt/quality
echo "== Directus: права публичного доступа (без входа)"
sql "select coalesce(string_agg(p.collection||':'||p.action, ', '), 'нет') from directus_permissions p join directus_access a on a.policy=p.policy where a.role is null and a.\"user\" is null;"
echo "== Directus: пользователи (роль | статус | 2FA | статический токен | последний вход)"
sql "select coalesce(r.name,'-')||' | '||u.status||' | 2FA '||(u.tfa_secret is not null)||' | токен '||(u.token is not null)||' | '||coalesce(to_char(u.last_access,'YYYY-MM-DD'),'-') from directus_users u left join directus_roles r on r.id=u.role;"
echo "== Directus: настройки безопасности"
sql "select 'попыток входа до блокировки='||coalesce(auth_login_attempts::text,'-')||', политика паролей='||coalesce(auth_password_policy,'нет') from directus_settings;"
echo "== резервные копии"; ls -1t backups/*.tar.gz 2>/dev/null | head -3; crontab -l 2>/dev/null | grep backup
echo "== ошибки сайта за сутки"; docker compose logs --since 24h site 2>&1 | grep -aiE 'error|exception' | tail -n 8
echo "== 4xx/5xx за сутки (Caddy, топ)"
docker compose logs --since 24h caddy 2>&1 | grep -aoE '"uri":"[^"]{1,90}"|"status":[0-9]{3}' | paste -d' ' - - | grep -E 'status":(4|5)' | sort | uniq -c | sort -rn | head -15
}
