# 文物新生

一册可以翻阅的文物与非遗共生图谱。

`文物新生` 是一个基于 FastAPI 和 React 的科普网站：在中国地图上查看非遗点位，把非遗项目、文物和传承人互相串起来，附带检索、公众反馈和内容管理后台。

## 能做什么

- 首页中国地图展示非遗点位，点击直达项目详情。
- 非遗、文物、传承人之间双向跳转，支持按地区和类别筛选。
- 关键词检索覆盖非遗与文物，搜索词会记入后台统计。
- 简介与当代传承支持 Markdown 编写，配图以画廊形式展示。
- 公众可以提交纠错或补充线索，后台按待处理 / 已采纳 / 已回复 / 已忽略流转。
- 管理后台在 `/admin`，分编辑和审核两种角色，包含四类内容维护、图片上传、今日与累计访问、近 7 日趋势和热词 Top 10。

## 本地跑起来

需要 Python 3.11+、Node.js 22+，以及 [uv](https://docs.astral.sh/uv/)。

后端：

```bash
cd backend
uv sync
uv run alembic upgrade head
uv run python seed.py   # 演示数据，可选
uv run uvicorn app.main:app --reload --port 8000
```

前端（另开一个终端）：

```bash
cd frontend
npm install
npm run dev
```

打开 <http://localhost:5173> 即可。`/api` 和 `/media` 已经代理到 `127.0.0.1:8000`，不用额外配 CORS。

想登录后台的话，先设置环境变量再启动后端（库里没有审核账号时会自动创建一个）：

```bash
export RR_SECRET_KEY="your-long-random-secret"
export RR_ADMIN_EMAIL="admin@example.com"
export RR_ADMIN_PASSWORD="your-password"
```

## 测试与构建

```bash
# backend/
uv run pytest

# frontend/
npm run lint
npm run build
npm run preview    # 在 4173 端口预览，解析规则与生产 Nginx 一致
npm run e2e        # 需 preview 已在运行
```

构建产物输出到 `frontend/dist/`。后端在线时执行 `npm run api:types` 可更新 OpenAPI 类型。

## 部署

仓库根目录带 `Dockerfile`，在 Railway 里从 GitHub 新建服务就能直接构建。容器里用 Nginx 托管前端 `dist/`，并把 `/api`、`/media`、`/robots.txt`、`/sitemap.xml` 反代到本机 FastAPI，与本地预览结构一致。

需要配置的环境与资源：

- PostgreSQL 插件，服务变量 `RR_DATABASE_URL` 填 `${{Postgres.DATABASE_URL}}`（应用会自动补上 `+psycopg`）
- `RR_SECRET_KEY`：固定 JWT 密钥，否则重启后已登录的会话全部失效
- `RR_SITE_URL`：站点对外地址，用于 `robots.txt` 和 `sitemap.xml`
- Volume 挂到 `/app/backend/media`，保存后台上传的图片
- 可选：`RR_ADMIN_EMAIL` / `RR_ADMIN_PASSWORD` 用于首次创建管理员；`RR_SEED_DEMO=1` 写入演示数据

镜像构建时后端还没启动，所以不包含预渲染 HTML；需要 SEO 快照的话，自行把 `npm run prerender` 接入构建或回写流程。

不用 Railway 的话，`deploy/nginx.conf` 是通用单机配置（标记 TODO 的域名和路径按实际替换），`deploy/backup.sh` 负责数据库与媒体目录备份。

## 已知限制

- 地图使用 DataV GeoAtlas 演示底图（`frontend/public/geo/china.json`），仅用于开发测试。正式部署前需自行替换为带审图号的授权底图（参考 GS(2019)3443）。
- 正文目前是 Markdown 文本域，没有所见即所得编辑器。
- 站内图片与引用资料的版权归原作者，MIT 许可证只覆盖代码。

## 更多文档

- [视觉与文案规范](docs/DESIGN.md)：前台「青石拓印」与后台「墨库朱批」的设计令牌
- [开发约定](docs/DEVELOPMENT.md)：目录结构、迁移方式、测试细节与待办事项

## 许可证

MIT License — 见 [LICENSE](LICENSE)。
