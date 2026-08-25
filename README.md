# 《文物新生：历史文化与非遗技术的共生传播》网站

以「文物 + 非遗」共生关系为核心的科普传播网站：中国地图展示非遗点位，非遗↔文物双向关联，检索与反馈入口，以及内容管理后台。

## 技术栈（已锁定）

| 层 | 选型 |
| --- | --- |
| 前端 | Vite + React + TypeScript 5.x + React Router + Tailwind CSS + ECharts |
| 地图 | ECharts + 中国 GeoJSON（离线，需带审图号合规底图） |
| SEO | Vike（React SSG）预渲染 + `sitemap.xml` + Open Graph（保持静态部署） |
| 后端 | Python 3.11+ / FastAPI / SQLAlchemy 2.0 / Pydantic |
| 数据库 | PostgreSQL（生产）；SQLite 仅本地开发/测试 |
| AI（阶段 4） | 基于资料的智能问答 / 智能检索（Python 侧实现） |

> 决策依据详见开发计划文档；本文档是工程层面的单一事实来源。

## 视觉规范

设计语言为「青石拓印」：全站是一册拓片册页——宣纸为底、松烟墨为主，朱砂只用于印章、地图点位与朱批式标记。

| 项 | 约定 |
| --- | --- |
| 色彩 | 宣纸 `paper #EEEBE0` / 新宣 `surface #F7F4EA` / 松烟墨 `ink #24221B` / 青石 `stone #6E7873` / 拓灰 `rub #A9A495` / 朱砂 `cinnabar #9E3B2C` |
| 字体 | 衬线（标题）/ 无衬线（正文）/ 楷体 `font-kai`（按语、引文）/ 等宽（编目数据） |
| 控件 | 三档高度 30 / 38 / 46px，按钮与输入框同档同高；`btn(-primary/-outline/-cinnabar/-paper)`、`input(-lg)`、`select` 工具类统一样式，不写一次性按钮 |
| 结构装置 | 题签 `ti-slip`、碑额双线 `rule-double-b`、反白拓片 `slab`、朱批 `zhu-mark`、钤印动效 `animate-stamp`（仅装饰，内容不依赖动画） |
| 版式 | 版心 `max-w-screen-2xl`，边距 `px-4 → sm:px-6 → lg:px-10`；圆角恒为 0；全页 5% 纸纹颗粒 |
| 标点 | 中文行文（UI 文案 + 注释）一律全角（GB/T 15834）；代码、URL、数字编号等纯英文语境保持半角 |
| 动效 | 克制优先；所有动画须兼容 `prefers-reduced-motion` |

## 目录结构

```
relic-revival/
├── frontend/           # Vite + React + TS（SPA，可静态部署）
│   └── src/
├── backend/            # FastAPI + SQLAlchemy + SQLite
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models/     # ORM 模型
│   │   ├── schemas/    # Pydantic 模型（API 契约）
│   │   └── routers/    # 路由（public / admin）
│   ├── migrations/     # Alembic 迁移
│   ├── seed.py         # 写入演示数据
│   └── pyproject.toml
└── README.md
```

## 开发命令

前端（在 `frontend/` 下）：

```bash
npm install
npm run dev       # 本地开发（Vite dev server，默认 5173）
npm run build     # 生产构建（静态文件输出到 dist/）
```

后端（在 `backend/` 下，使用 uv）：

```bash
uv sync                         # 安装依赖（自动建 .venv）
uv run alembic upgrade head     # 创建/升级数据库结构
uv run python seed.py           # 写入 demo 演示数据（幂等）
uv run uvicorn app.main:app --reload --port 8000
# 健康检查：GET http://127.0.0.1:8000/api/health

# 后端运行后，在 frontend/ 下生成完整 OpenAPI TypeScript 类型
cd ../frontend
npm run api:types
npm run build
```

## 管理后台

- **地址**：`/admin`(公开站不提供入口链接，直接访问该路径）;`robots.txt` 已 disallow。
- **建号**：后端首次启动时，若配置了 `RR_ADMIN_EMAIL` 与 `RR_ADMIN_PASSWORD` 且库中无管理员，自动创建单管理员（幂等）；不提供注册与找回密码。
- **登录**：签发 JWT（默认 12 小时有效，经 `RR_TOKEN_EXPIRE_HOURS` 调整），登录接口按 IP 限流（每分钟 5 次）。
- **密钥**：`RR_SECRET_KEY` 生产环境必须显式配置；缺省时每次启动随机生成，重启后所有已签发 token 失效。
- **功能**：反馈审核（状态流转：待处理/已采纳/已回复/已忽略），非遗/文物/传承人/地区 CRUD，图片上传（jpg/png/webp ≤ 5MB，存 `backend/media/`，经 `/media/` 访问；该目录不入库）。

### 数据库迁移策略

- **初始迁移已生成**：`migrations/versions/` 下已有一条干净的 `initial` 迁移，对应当前已对齐计划书 7.2 的模型。
- **建表**：`uv run alembic upgrade head` 负责建表；`uv run python seed.py` 只填充演示数据，不再调用 `create_all`。
- **后续变更**：每次提交的 schema 变更合并成一条迁移（autogenerate 后把该次提交内的所有改动归为一条），与代码一起提交，不逐字段堆迁移。
- **本地重建**：删除 `backend/relic_revival.db` 后，依次运行 `uv run alembic upgrade head` 与 `uv run python seed.py`。

## 数据模型（核心字段）

ORM 模型定义在 `backend/app/models/__init__.py`，全部继承 `Timestamped`（`id/source/license/status/created_at/updated_at`），字段已对齐计划书 7.2：

- **Region（地区）**：`name`、`code`、`description`、`longitude`、`latitude`、`level`（省/市/县）。
- **Heritage（非遗项目）**：`name`、`category`、`description`（基本介绍）、`era`（时代）、`contemporary`（当代发展）、`cover_image`、`sort`，并关联 `region/inheritors/artifacts/media/tags`。
- **Artifact（文物）**：`name`、`era`、`category`、`description`（基本介绍）、`unearthed_from`（出土地点/来源）、`current_location`（现藏位置）、`story`（历史故事）、`cover_image`。
- **Inheritor（传承人）**：`name`、`bio`、`avatar`。
- **Media（媒体）**：`url`、`alt_text`、`media_type`（图片/音频/视频）、`sort`。
- **Feedback（反馈）**：`message`、`email`、`feedback_type`（纠错/建议/素材/其他）、`contact`、`attachment`、`target_type`、`target_id`。
- **User（用户）**：`email`、`display_name`、`password_hash`、`is_admin`。

## 部署要点（学校环境未定，先按最通用形态准备）

- **前端**：`npm run build` 得到纯静态文件，任何能放静态文件的环境均可。
- **后端**：生产使用 PostgreSQL；SQLite 仅用于本地开发与测试。
- **反向代理**：Nginx 托管前端静态文件，并把 `/api` 反代到后端，实现前后端同源、绕开 CORS。
- **SPA 路由**：Nginx 需 `try_files $uri /index.html;`，否则 `/heritage/:id` 直接刷新会 404。
- **数据库**：通过 `RR_DATABASE_URL=postgresql+psycopg://...` 配置生产 PostgreSQL；迁移由 Alembic 管理。本地/测试可使用 SQLite，但不作为生产数据库。

## 已规避的工程坑（约定）

1. **前后端契约**：后端 FastAPI 自动生成 OpenAPI（`/openapi.json`），前端用 `openapi-typescript` 生成 TS 类型，避免前后端字段不一致。
2. **依赖锁定**：前端 `package-lock.json`，后端 `uv.lock`，版本全部钉死。
3. **CORS**：开发期 Vite 代理或 CORS 白名单；生产经 Nginx 同源反代，不走跨域直连。
4. **迁移粒度**：初始迁移已生成；之后一次提交的 schema 变更合并为一条迁移，不逐字段堆。

## 合规红线（上线前必须人工复核）

- **地图**：开发期使用 **DataV GeoAtlas 演示底图**（`frontend/public/geo/china.json`，含 34 省级 + 南海诸岛），代码与页面均已标注「开发演示、需替换」。**上线前必须替换为带审图号且有授权的标准底图（参考 GS(2019)3443）**，并对边界与点位做人工复核，不发布不准确或敏感的地理信息。
- **版权**：图片 / 文字 / 引用资料标明来源与作者，来源必填。

## 路线图（约 6 个月）

| 阶段 | 重点 |
| --- | --- |
| 0 准备 | 落实学校部署环境；整理内容三元组（20–30 组）；确认地图审图号底图；视觉规范 |
| 1 MVP | 骨架、路由、地图首页 + 点位、非遗 / 文物详情页、关联跳转 |
| 2 检索 + 反馈 + 后台 | 检索 / 筛选、反馈表单 + 后台、基础 CRUD、点位管理 |
| 3 完整体验 | 富文本 / 媒体、相关推荐、移动端、SEO 预渲染、无障碍 |
| 4 AI | 基于资料的智能问答 / 智能检索（核心之后做） |
| 5 测试上线 | 测试、地图合规复核、部署、备案（如需）、迭代 |
