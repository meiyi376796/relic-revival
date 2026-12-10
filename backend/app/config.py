"""应用配置。所有可调参数通过环境变量或 .env 覆盖（前缀 RR_）。"""

import secrets

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="RR_", env_file=".env")

    app_name: str = "文物新生 API"
    version: str = "0.1.0"

    # SQLite 起步；切换 PostgreSQL 时只改 database_url 即可（database.py 的 SQLite 参数会自动失效）
    database_url: str = "sqlite:///./relic_revival.db"

    @field_validator("database_url", mode="before")
    @classmethod
    def _normalize_pg_scheme(cls, value: object) -> object:
        # Railway 等平台 Postgres 插件注入的连接串是 postgresql:// 前缀，而项目只装了
        # psycopg3（SQLAlchemy 需要 postgresql+psycopg://），这里统一归一化，免得手改
        if isinstance(value, str) and value.startswith("postgresql://"):
            return "postgresql+psycopg://" + value.removeprefix("postgresql://")
        return value

    # 本地开发时前端（Vite dev server）来源；生产环境经 Nginx 同源反代，无需 CORS
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    # JWT 签名密钥。默认每次启动随机生成（重启后旧 token 全部失效）；生产环境必须用 RR_SECRET_KEY 固定
    secret_key: str = Field(default_factory=lambda: secrets.token_urlsafe(32))

    # 首次启动自动创建管理员的凭据：两者都配置且库中尚无审核账号时生效（幂等），不配置则跳过
    admin_email: str | None = None
    admin_password: str | None = None

    # 上传图片存储目录（相对后端工作目录），运行时自动创建
    media_dir: str = "./media"

    # 管理后台 token 有效期（小时）
    token_expire_hours: int = 12

    # 站点对外地址（生产域名），用于 robots.txt / sitemap.xml 中的绝对 URL
    site_url: str = "http://localhost:4173"


settings = Settings()
