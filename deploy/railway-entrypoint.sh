#!/bin/sh
# Railway 容器启动入口：Nginx 对外监听 $PORT，uvicorn 走容器回环，迁移先行。
# 环境变量（在 Railway 面板配置）：
#   RR_SECRET_KEY       必填，JWT 签名密钥（不固定则每次重启后登录态全部失效）
#   RR_DATABASE_URL     接 Postgres 插件，直接引用 ${{Postgres.DATABASE_URL}} 即可（config.py 会归一化 scheme）
#   RR_ADMIN_EMAIL / RR_ADMIN_PASSWORD  首次启动自动创建管理员（幂等，可后续删掉）
#   RR_SITE_URL         对外地址，如 https://xxx.up.railway.app（用于 robots.txt / sitemap.xml）
#   RR_MEDIA_DIR        上传目录，配合 Volume 挂载持久化（默认 ./media）
#   RR_SEED_DEMO        设为 1 时启动前写入演示数据（幂等，首次部署用，之后可移除）
set -e

PORT="${PORT:-8080}"
sed -i "s/__PORT__/${PORT}/" /etc/nginx/nginx.conf
nginx -t
nginx

cd /app/backend
uv run alembic upgrade head
if [ -n "$RR_SEED_DEMO" ]; then
    uv run python seed.py
fi

exec uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
