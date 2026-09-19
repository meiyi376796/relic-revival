"""FastAPI 应用入口。"""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import hash_password
from app.config import settings
from app.database import SessionLocal, get_db
from app.models import Artifact, Heritage, User
from app.routers.admin import router as admin_router
from app.routers.public import router as public_router


def create_default_admin() -> None:
    """配置了 RR_ADMIN_EMAIL/RR_ADMIN_PASSWORD 且库中尚无审核账号时创建（幂等）。"""
    if not (settings.admin_email and settings.admin_password):
        return
    db = SessionLocal()
    try:
        has_admin = db.scalar(select(func.count()).select_from(User).where(User.role == "reviewer"))
        if not has_admin:
            db.add(
                User(
                    email=settings.admin_email,
                    display_name="管理员",
                    password_hash=hash_password(settings.admin_password),
                    role="reviewer",
                )
            )
            db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_default_admin()
    yield


app = FastAPI(title=settings.app_name, version=settings.version, lifespan=lifespan)
app.include_router(public_router)
app.include_router(admin_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 上传目录运行时自动创建，经 /media 静态暴露
Path(settings.media_dir).mkdir(parents=True, exist_ok=True)
app.mount("/media", StaticFiles(directory=settings.media_dir), name="media")


@app.get("/api/health", tags=["system"])
def health() -> dict:
    return {"status": "ok", "app": settings.app_name, "version": settings.version}


@app.get("/robots.txt", response_class=PlainTextResponse, include_in_schema=False)
def robots() -> str:
    return f"User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: {settings.site_url}/sitemap.xml\n"


# sitemap 收录内容页：首页、两个名录、关于，以及全部非遗/文物详情页
SITEMAP_STATIC_PATHS = ["/", "/heritage", "/artifact", "/about"]


@app.get("/sitemap.xml", include_in_schema=False)
def sitemap(db: Session = Depends(get_db)) -> Response:
    def entry(loc: str, updated_at=None) -> str:
        lastmod = f"<lastmod>{updated_at:%Y-%m-%d}</lastmod>" if updated_at else ""
        return f"<url><loc>{settings.site_url}{loc}</loc>{lastmod}</url>"

    entries = [entry(path) for path in SITEMAP_STATIC_PATHS]
    for model, prefix in ((Heritage, "/heritage"), (Artifact, "/artifact")):
        for item_id, updated_at in db.execute(select(model.id, model.updated_at)).all():
            entries.append(entry(f"{prefix}/{item_id}", updated_at))
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(entries) + "</urlset>"
    )
    return Response(content=xml, media_type="application/xml")
