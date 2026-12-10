# 开发约定

## 目录结构

```
relic-revival/
├── frontend/           # Vite + React + TS
│   ├── src/
│   │   ├── api/        # OpenAPI 生成类型（generated.ts）
│   │   ├── components/ # 公共组件与后台组件（admin/）
│   │   ├── hooks/      # useApi 等数据请求 Hook
│   │   ├── lib/        # API 请求封装与工具
│   │   └── pages/      # 公开页与后台页（admin/）
│   └── scripts/        # serve.mjs（预览）/ prerender.mjs（预渲染）/ e2e-check.mjs（冒烟）
├── backend/            # FastAPI + SQLAlchemy 2.0
│   ├── app/
│   │   ├── main.py     # 应用入口与 robots/sitemap
│   │   ├── config.py   # RR_ 前缀环境变量配置
│   │   ├── database.py # 引擎与会话
│   │   ├── auth.py     # JWT 鉴权与滑动窗口限流
│   │   ├── models/     # ORM 模型
│   │   ├── schemas/    # Pydantic 模型
│   │   └── routers/    # public / admin 路由
│   ├── migrations/     # Alembic 迁移
│   ├── tests/          # pytest 集成测试
│   └── seed.py         # 演示数据（幂等）
├── deploy/             # Nginx 配置、Railway 启动脚本、备份脚本
└── Dockerfile          # Railway 一体化镜像
```

## 数据库迁移

迁移由 Alembic 管理，只保留一条 `initial`。改表结构时删掉 `migrations/versions/` 下的旧文件，重新 autogenerate，不逐版本叠加。`seed.py` 只写演示数据。

本地重建：删掉 `backend/relic_revival.db`，再依次跑 `uv run alembic upgrade head` 和 `uv run python seed.py`。

## 测试

- 后端在 `backend/` 下跑 `uv run pytest`，每个用例使用独立的内存 SQLite。
- E2E 冒烟先启动 `npm run preview`，再跑 `npm run e2e`。覆盖 9 个公开页 × 3 种视口（1440 / 375 / 360），检查横向溢出、控制台报错和失败请求。

## 数据模型

模型在 `backend/app/models/__init__.py`。内容与账号实体继承 `Timestamped`（`id/source/license/status/created_at/updated_at`）：Region、Heritage、Artifact、Inheritor、Feedback、Media、User。`StatsEvent` 是只追加的事件表，只有 `id/kind/value/created_at`。Heritage 与 Artifact 为多对多。

## 已完成与待办

已完成：地图与双向关联、检索与公众反馈、管理后台与访问统计、Markdown 正文、媒体画廊、相关推荐、移动端适配、构建后预渲染与 SEO 元信息。

待办：

- 整理 20–30 组内容三元组，替换带审图号的正式地图底图
- 基于资料的 AI 问答与智能检索
- 所见即所得富文本编辑器（目前使用 Markdown）
