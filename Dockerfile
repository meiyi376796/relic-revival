# syntax=docker/dockerfile:1
# 文物新生 · Railway 一体化镜像：前端构建 + Nginx 静态托管 + FastAPI 反代（对齐 deploy/nginx.conf 的同源结构）
# 预渲染（npm run prerender）需后端在线，不进镜像构建，部署后可另行对线上地址执行。

# ---------- 阶段 1：构建前端 ----------
FROM node:22-alpine AS frontend-build
WORKDIR /build
# 跳过 Playwright 浏览器下载（仅预渲染需要，镜像内不跑）
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---------- 阶段 2：运行时（Python + Nginx） ----------
FROM python:3.13-slim AS runtime

# uv 安装后端依赖（与本地开发一致，使用 uv.lock 锁定）
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

RUN apt-get update \
    && apt-get install -y --no-install-recommends nginx \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app/backend
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev
COPY backend/ ./

# 前端产物交给 Nginx 托管
COPY --from=frontend-build /build/dist /srv/frontend/dist

COPY deploy/nginx.railway.conf /etc/nginx/nginx.conf
COPY deploy/railway-entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

CMD ["/entrypoint.sh"]
