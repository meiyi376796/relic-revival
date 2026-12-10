# 《文物新生：历史文化与非遗技术的共生传播》网站

以「文物 + 非遗」共生关系为核心的科普传播网站：中国地图展示非遗点位，非遗↔文物双向关联，检索与反馈入口，以及内容管理后台。

## 技术栈（已锁定）

| 层 | 选型 |
| --- | --- |
| 前端 | Vite + React + TypeScript 5.x + React Router + Tailwind CSS + ECharts |
| 地图 | ECharts + 中国 GeoJSON（离线，需带审图号合规底图） |
| SEO（阶段 3） | 构建后预渲染（Playwright 快照）+ `sitemap.xml` + Open Graph（保持静态部署） |
| 后端 | Python 3.13 / FastAPI / SQLAlchemy 2.0 / Pydantic |
| 数据库 | PostgreSQL（生产）；SQLite 仅本地开发/测试 |
| AI（阶段 4） | 基于资料的智能问答 / 智能检索（Python 侧实现） |

## 视觉规范

设计语言为「青石拓印」：全站是一册拓片册页——宣纸为底、松烟墨为主，朱砂只用于印章、地图点位与朱批式标记。

| 项 | 约定 |
| --- | --- |
| 色彩 | 宣纸 `paper #EEEBE0` / 新宣 `surface #F7F4EA` / 松烟墨 `ink #24221B` / 青石 `stone #636C68` / 拓灰 `rub #A9A495` / 朱砂 `cinnabar #9E3B2C` |
| 字体 | 衬线（标题）/ 无衬线（正文）/ 楷体 `font-kai`（按语、引文）/ 等宽（编目数据） |
| 控件 | 三档高度 30 / 38 / 46px，按钮与输入框同档同高；`btn(-primary/-outline/-cinnabar/-paper)`、`input(-lg)`、`select` 工具类统一样式，不写一次性按钮 |
| 结构装置 | 题签 `ti-slip`、碑额双线 `rule-double-b`、反白拓片 `slab`、朱批 `zhu-mark`、钤印动效 `animate-stamp`（仅装饰，内容不依赖动画） |
| 版式 | 版心 `max-w-screen-2xl`，边距 `px-4 → sm:px-6 → lg:px-10`；圆角恒为 0；全页 5% 纸纹颗粒 |
| 标点 | 中文行文（UI 文案 + 注释）一律全角（GB/T 15834）；代码、URL、数字编号等纯英文语境保持半角 |
| 动效 | 克制优先；所有动画须兼容 `prefers-reduced-motion` |

> 管理后台为独立的暗色系统「墨库朱批」：样式全部收在 `.admin-root` 作用域内，令牌以 `--adm-*` 命名，与上表令牌并存不冲突。

## 目录结构

```
relic-revival/
├── frontend/           # Vite + React + TS（SPA，可静态部署）
│   ├── src/
│   └── scripts/        # serve.mjs（预览）/ prerender.mjs（预渲染）/ e2e-check.mjs（冒烟）
├── backend/            # FastAPI + SQLAlchemy + SQLite
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── auth.py     # 鉴权与限流
│   │   ├── models/     # ORM 模型
│   │   ├── schemas/    # Pydantic 模型（API 契约）
│   │   └── routers/    # 路由（public / admin）
│   ├── migrations/     # Alembic 迁移
│   ├── tests/          # pytest 集成测试
│   ├── seed.py         # 写入演示数据
│   └── pyproject.toml
├── deploy/             # 部署：nginx.conf / nginx.railway.conf（站点配置）/ railway-entrypoint.sh / backup.sh（备份）
└── README.md
```

## 开发命令

前端（在 `frontend/` 下）：

```bash
npm install
npm run dev         # 本地开发（Vite dev server，默认 5173）
npm run lint        # oxlint 静态检查
npm run build       # 生产构建（静态文件输出到 dist/）
npm run prerender   # 预渲染内容页为静态 HTML（需后端 API 在线）
npm run preview     # 预览 dist/（解析规则与生产 Nginx 一致，:4173）
npm run e2e         # E2E 冒烟：9 公开页 × 3 视口，查溢出与报错（需 preview 在线）
```

后端（在 `backend/` 下，使用 uv）：

```bash
uv sync                         # 安装依赖（自动建 .venv）
uv run alembic upgrade head     # 创建/升级数据库结构
uv run python seed.py           # 写入 demo 演示数据（幂等）
uv run uvicorn app.main:app --reload --port 8000
uv run pytest                   # 后端测试（每用例独立内存库，不碰本地数据）
# 健康检查：GET http://127.0.0.1:8000/api/health

# 后端运行后，在 frontend/ 下生成完整 OpenAPI TypeScript 类型
cd ../frontend
npm run api:types
npm run build
```

## 管理后台

后台入口是 `/admin`，公开站不提供链接，`robots.txt` 已 disallow。账号分两种角色：编辑负责内容维护，审核另有反馈流转与账号管理权限。首次启动时若配置了 `RR_ADMIN_EMAIL` 与 `RR_ADMIN_PASSWORD` 且库中无审核账号，会自动创建一个（幂等）；其余账号由审核角色在「账号」页创建与删除，不提供公开注册与找回密码。登录签发 JWT，默认 12 小时有效，可用 `RR_TOKEN_EXPIRE_HOURS` 调整；登录接口按 IP 限流（每分钟 5 次），公开反馈接口同样限流（每 10 分钟 10 条，超限返回 429）。`RR_SECRET_KEY` 在生产环境必须显式配置——缺省时每次启动随机生成，重启后已签发的 token 全部失效。

功能上，后台覆盖反馈审核（状态流转：待处理/已采纳/已回复/已忽略）与非遗、文物、传承人、地区四类内容的 CRUD。总览页另有站点统计：公开站页面访问经 `POST /api/stats/track` 打点（sendBeacon，后台路径不计入），检索词由搜索接口落库，聚合出今日/累计访问、近 7 日序列与热词 Top 10。图片在后台上传（jpg/png/webp，不超过 5MB），存于 `backend/media/`、经 `/media/` 访问，该目录不入库。

## 数据库迁移

表结构由 Alembic 管理，全程只有一条 `initial` 迁移：schema 变更时删除 `migrations/versions/` 旧文件后 autogenerate 重建，不逐版本堆叠。`uv run alembic upgrade head` 建表，`seed.py` 只填充演示数据。本地重建：删除 `backend/relic_revival.db`，依次运行迁移与 seed。

## 数据模型

模型定义在 `backend/app/models/__init__.py`，字段细节以源码为准。所有实体继承 `Timestamped`（自带 `id/source/license/status/created_at/updated_at`）。核心实体：Region（地区）、Heritage（非遗项目，关联地区与传承人，与文物多对多）、Artifact（文物）、Inheritor（传承人）、Feedback（反馈），另有 Media（媒体附件）、StatsEvent（站点统计事件）与 User（管理员）。

## 部署

学校环境未定，先按最通用形态准备：前端 `npm run build && npm run prerender` 产出预渲染静态文件（预渲染需后端 API 在线，经 `RR_API_URL` 指定）；后端生产用 PostgreSQL，经 `RR_DATABASE_URL=postgresql+psycopg://...` 切换，迁移照旧走 Alembic。Nginx 托管前端静态文件并把 `/api`、`/media`、`/robots.txt`、`/sitemap.xml` 反代到后端，前后端同源、无需 CORS；SPA 路由配 `try_files $uri $uri/ /index.html;`（`$uri/` 命中预渲染的目录 index，缺 `$uri/` 详情页直刷会 404）。`robots.txt` 与 `sitemap.xml` 由后端动态生成，对外域名经 `RR_SITE_URL` 配置。

完整站点配置见 `deploy/nginx.conf`（标记 TODO 的域名与路径按实际替换）；备份用 `deploy/backup.sh`：`pg_dump` 导出数据库 + 打包媒体目录，保留最近 14 份（`RR_BACKUP_KEEP`），建议 cron 每日执行。PostgreSQL 兼容性已在 PG 17 上实测（迁移、seed、公开与后台接口、统计聚合）。

### Railway（一体化容器）

根目录 `Dockerfile` 构建单容器镜像：Node 构建前端 → Nginx 托管 `dist/` 并反代 `/api`、`/media`、`/robots.txt`、`/sitemap.xml` 给回环 uvicorn（`deploy/nginx.railway.conf` + `deploy/railway-entrypoint.sh`），与上述同源结构一致，前端与 CORS 无需改动。平台侧配置：

1. 从 GitHub 部署该服务，Railway 自动识别根目录 `Dockerfile`；
2. 添加 Postgres 插件，服务变量 `RR_DATABASE_URL` 直接引用 `${{Postgres.DATABASE_URL}}`（`app/config.py` 会把 `postgresql://` 前缀归一化为 `postgresql+psycopg://`）；
3. 配置 `RR_SECRET_KEY`（不固定则每次重启后登录态失效）、`RR_SITE_URL`（对外地址，用于 robots.txt / sitemap.xml），按需配置 `RR_ADMIN_EMAIL` / `RR_ADMIN_PASSWORD`（首次启动自动建管理员，幂等）；
4. Volume 挂载到 `/app/backend/media` 持久化上传图片；
5. 首次部署演示数据：临时加 `RR_SEED_DEMO=1`，写入后可移除。

容器文件系统易失，SQLite 不可用于该环境；预渲染（`npm run prerender`）需后端在线，不进镜像构建，可在部署后对线上地址另行执行。

## 合规红线（上线前必须人工复核）

- 地图：开发期使用 DataV GeoAtlas 演示底图（`frontend/public/geo/china.json`，含 34 省级 + 南海诸岛），上线前必须替换为带审图号且有授权的标准底图（参考 GS(2019)3443），并对边界与点位做人工复核。
- 版权：图片、文字、引用资料均须标明来源与作者，来源必填。

## 路线图（约 6 个月）

| 阶段 | 重点 |
| --- | --- |
| 0 准备 | 落实学校部署环境；整理内容三元组（20–30 组）；确认地图审图号底图；视觉规范 |
| 1 MVP | 骨架、路由、地图首页 + 点位、非遗 / 文物详情页、关联跳转 |
| 2 检索 + 反馈 + 后台 | 检索 / 筛选、反馈表单 + 后台、基础 CRUD、点位管理 |
| 3 完整体验 | 富文本 / 媒体、相关推荐、移动端、SEO 预渲染、无障碍 |
| 4 AI | 基于资料的智能问答 / 智能检索（核心之后做） |
| 5 测试上线 | 测试、地图合规复核、部署、备案（如需）、迭代 |

> 当前进度：阶段 1–2 已落地，阶段 3 除富文本外已完成；阶段 0 的内容整理与合规底图确认尚未完成。
