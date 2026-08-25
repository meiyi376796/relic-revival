"""FastAPI 应用入口。"""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func, select

from app.auth import hash_password
from app.config import settings
from app.database import SessionLocal
from app.models import User
from app.routers.admin import router as admin_router
from app.routers.public import router as public_router


def create_default_admin() -> None:
    """配置了 RR_ADMIN_EMAIL/RR_ADMIN_PASSWORD 且库中尚无管理员时创建管理员（幂等）。"""
    if not (settings.admin_email and settings.admin_password):
        return
    db = SessionLocal()
    try:
        has_admin = db.scalar(select(func.count()).select_from(User).where(User.is_admin.is_(True)))
        if not has_admin:
            db.add(
                User(
                    email=settings.admin_email,
                    display_name="管理员",
                    password_hash=hash_password(settings.admin_password),
                    is_admin=True,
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
