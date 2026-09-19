#!/usr/bin/env bash
# 文物新生 · 备份脚本：pg_dump 数据库 + 打包媒体目录，保留最近 N 份。
# 用法：RR_DATABASE_URL=postgresql+psycopg://user:pass@host:5432/dbname ./backup.sh
# 建议 cron：每天凌晨一次，如 23 3 * * * /opt/relic-revival/deploy/backup.sh
set -euo pipefail

DB_URL="${RR_DATABASE_URL:?需要 RR_DATABASE_URL（形如 postgresql+psycopg://...）}"
MEDIA_DIR="${RR_MEDIA_DIR:-$(dirname "$0")/../backend/media}"
BACKUP_DIR="${RR_BACKUP_DIR:-/var/backups/relic-revival}"
KEEP="${RR_BACKUP_KEEP:-14}"

# pg_dump 只认标准 URI，去掉 SQLAlchemy 的驱动标记
PG_URI="${DB_URL/postgresql+psycopg:/postgresql:}"

stamp="$(date +%Y%m%d-%H%M%S)"
out="$BACKUP_DIR/$stamp"
mkdir -p "$out"

pg_dump --format=custom --file="$out/db.dump" "$PG_URI"
[ -d "$MEDIA_DIR" ] && tar -czf "$out/media.tar.gz" -C "$(dirname "$MEDIA_DIR")" "$(basename "$MEDIA_DIR")"

# 轮转：按时间序只留最近 KEEP 份
dirs="$(ls -1d "$BACKUP_DIR"/20* 2>/dev/null | sort)"
excess=$(( $(echo "$dirs" | grep -c .) - KEEP ))
if [ "$excess" -gt 0 ]; then
  echo "$dirs" | head -n "$excess" | xargs rm -rf
fi

echo "备份完成：$out"
