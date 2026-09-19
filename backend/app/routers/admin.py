"""管理后台 API 路由。除登录外全部要求管理员 token。"""

from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, Request, UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.auth import (
    check_login_rate_limit,
    create_access_token,
    get_admin_user,
    get_reviewer_user,
    hash_password,
    verify_password,
)
from app.config import settings
from app.database import get_db
from app.models import Artifact, Feedback, Heritage, Inheritor, Media, Region, StatsEvent, User
from app.routers.public import artifact_dto, heritage_dto, paginate, region_dto
from app.schemas import (
    AdminTrafficOut,
    ArtifactIn,
    ArtifactOut,
    ArtifactPage,
    FeedbackOut,
    FeedbackPage,
    FeedbackStatusIn,
    HeritageIn,
    HeritageOut,
    HeritagePage,
    InheritorAdminOut,
    InheritorAdminPage,
    InheritorIn,
    LoginIn,
    MediaOut,
    RegionIn,
    RegionOut,
    RegionPage,
    TokenOut,
    TopTermOut,
    TrafficDayOut,
    UserIn,
    UserOut,
)

router = APIRouter(prefix="/api/admin", tags=["admin"])

# 允许的上传图片类型：MIME 与扩展名必须同时匹配
_IMAGE_TYPES = {"image/jpeg": {".jpg", ".jpeg"}, "image/png": {".png"}, "image/webp": {".webp"}}
_MAX_UPLOAD_BYTES = 5 * 1024 * 1024


def admin_inheritor_dto(item: Inheritor) -> InheritorAdminOut:
    return InheritorAdminOut.model_validate(item)


def _get_or_404(db: Session, model: type, item_id: str):
    item = db.get(model, item_id)
    if not item:
        raise HTTPException(404, f"{model.__name__} not found")
    return item


def _sync_media(item: Heritage | Artifact, urls: list[str]) -> None:
    """media_urls 给了就按列表对齐：移除不在列表的，缺失的新建，sort 按列表顺序重排。"""
    kept = {m.url: m for m in item.media if m.url in urls}
    item.media = [kept.get(u) or Media(url=u) for u in dict.fromkeys(urls)]
    for i, m in enumerate(item.media):
        m.sort = i


def _load_artifacts(db: Session, ids: list[str]) -> list[Artifact]:
    """按 id 列表取文物，用于多对多关联的整体替换。"""
    if not ids:
        return []
    return list(db.scalars(select(Artifact).where(Artifact.id.in_(ids))).all())


def _load_heritages(db: Session, ids: list[str]) -> list[Heritage]:
    """按 id 列表取非遗，用于多对多关联的整体替换。"""
    if not ids:
        return []
    return list(db.scalars(select(Heritage).where(Heritage.id.in_(ids))).all())


def _require_fk(db: Session, model: type, fk_id: str | None) -> None:
    """请求体里的单值外键给了就必须存在，否则 422。"""
    if fk_id is not None and db.get(model, fk_id) is None:
        raise HTTPException(422, f"{model.__name__} not found")


@router.post("/login", response_model=TokenOut)
def login(payload: LoginIn, request: Request, db: Session = Depends(get_db)):
    client_ip = request.client.host if request.client else "unknown"
    check_login_rate_limit(client_ip)
    user = db.scalar(select(User).where(User.email == payload.email))
    # 错误信息不区分「邮箱不存在」与「密码错误」，避免账号枚举
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(401, "Invalid email or password")
    return TokenOut(
        token=create_access_token(user.id),
        expires_in=settings.token_expire_hours * 3600,
        role=user.role,
    )


# ---- 站点统计 ----


@router.get("/stats/traffic", response_model=AdminTrafficOut)
def stats_traffic(db: Session = Depends(get_db), admin: User = Depends(get_admin_user)):
    day = func.date(StatsEvent.created_at)
    is_pageview = StatsEvent.kind == "pageview"

    pv_total = db.scalar(select(func.count()).select_from(StatsEvent).where(is_pageview)) or 0
    today = datetime.now(UTC).date()
    pv_today = db.scalar(select(func.count()).select_from(StatsEvent).where(is_pageview, day == today)) or 0

    # func.date 在 SQLite 返回 str、PostgreSQL 返回 date，统一 str 后按 ISO 日期对齐
    rows = db.execute(select(day, func.count()).where(is_pageview).group_by(day)).all()
    counts = {str(d): c for d, c in rows}
    # 近 7 日连续序列，无访问的日期补 0
    pv_by_day = [
        TrafficDayOut(date=(today - timedelta(days=i)).isoformat(), count=counts.get((today - timedelta(days=i)).isoformat(), 0))
        for i in range(6, -1, -1)
    ]

    term_rows = db.execute(
        select(StatsEvent.value, func.count())
        .where(StatsEvent.kind == "search")
        .group_by(StatsEvent.value)
        .order_by(func.count().desc(), StatsEvent.value)
        .limit(10)
    ).all()

    return AdminTrafficOut(
        pv_today=pv_today,
        pv_total=pv_total,
        pv_by_day=pv_by_day,
        top_terms=[TopTermOut(term=term, count=c) for term, c in term_rows],
    )


# ---- 反馈管理 ----


@router.get("/feedback", response_model=FeedbackPage)
def list_feedback(
    status: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    stmt = select(Feedback).order_by(Feedback.created_at.desc())
    if status:
        stmt = stmt.where(Feedback.status == status)
    return paginate(stmt, page, page_size, db, FeedbackOut.model_validate)


@router.put("/feedback/{item_id}", response_model=FeedbackOut)
def update_feedback(
    item_id: str,
    payload: FeedbackStatusIn,
    db: Session = Depends(get_db),
    admin: User = Depends(get_reviewer_user),
):
    item = _get_or_404(db, Feedback, item_id)
    item.status = payload.status
    db.commit()
    db.refresh(item)
    return FeedbackOut.model_validate(item)


# ---- 地区 CRUD ----


@router.get("/regions", response_model=RegionPage)
def list_regions(
    q: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    stmt = select(Region).order_by(Region.name)
    if q:
        stmt = stmt.where(Region.name.ilike(f"%{q}%"))
    return paginate(stmt, page, page_size, db, region_dto)


@router.post("/regions", response_model=RegionOut, status_code=201)
def create_region(payload: RegionIn, db: Session = Depends(get_db), admin: User = Depends(get_admin_user)):
    item = Region(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return region_dto(item)


@router.put("/regions/{item_id}", response_model=RegionOut)
def update_region(
    item_id: str,
    payload: RegionIn,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    item = _get_or_404(db, Region, item_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(item, key, value)
    db.commit()
    db.refresh(item)
    return region_dto(item)


@router.delete("/regions/{item_id}", status_code=204)
def delete_region(item_id: str, db: Session = Depends(get_db), admin: User = Depends(get_admin_user)):
    db.delete(_get_or_404(db, Region, item_id))
    db.commit()


# ---- 非遗 CRUD ----


@router.get("/heritages", response_model=HeritagePage)
def list_heritages(
    q: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    stmt = (
        select(Heritage)
        .options(
            selectinload(Heritage.region),
            selectinload(Heritage.inheritors),
            selectinload(Heritage.artifacts).selectinload(Artifact.heritages),
            selectinload(Heritage.media),
        )
        .order_by(Heritage.name)
    )
    if q:
        stmt = stmt.where(Heritage.name.ilike(f"%{q}%"))
    return paginate(stmt, page, page_size, db, heritage_dto)


@router.post("/heritages", response_model=HeritageOut, status_code=201)
def create_heritage(payload: HeritageIn, db: Session = Depends(get_db), admin: User = Depends(get_admin_user)):
    _require_fk(db, Region, payload.region_id)
    item = Heritage(**payload.model_dump(exclude={"artifact_ids", "media_urls"}))
    if payload.artifact_ids is not None:
        item.artifacts = _load_artifacts(db, payload.artifact_ids)
    if payload.media_urls is not None:
        _sync_media(item, payload.media_urls)
    db.add(item)
    db.commit()
    db.refresh(item)
    return heritage_dto(item)


@router.put("/heritages/{item_id}", response_model=HeritageOut)
def update_heritage(
    item_id: str,
    payload: HeritageIn,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    item = _get_or_404(db, Heritage, item_id)
    fields = payload.model_dump(exclude={"artifact_ids", "media_urls"}, exclude_unset=True)
    if "region_id" in fields:
        _require_fk(db, Region, fields["region_id"])
    for key, value in fields.items():
        setattr(item, key, value)
    # artifact_ids 给了就整体替换，没给（None）保持原有关联不动
    if payload.artifact_ids is not None:
        item.artifacts = _load_artifacts(db, payload.artifact_ids)
    if payload.media_urls is not None:
        _sync_media(item, payload.media_urls)
    db.commit()
    db.refresh(item)
    return heritage_dto(item)


@router.delete("/heritages/{item_id}", status_code=204)
def delete_heritage(item_id: str, db: Session = Depends(get_db), admin: User = Depends(get_admin_user)):
    db.delete(_get_or_404(db, Heritage, item_id))
    db.commit()


# ---- 文物 CRUD ----


@router.get("/artifacts", response_model=ArtifactPage)
def list_artifacts(
    q: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    stmt = (
        select(Artifact)
        .options(selectinload(Artifact.heritages), selectinload(Artifact.media))
        .order_by(Artifact.name)
    )
    if q:
        stmt = stmt.where(Artifact.name.ilike(f"%{q}%"))
    return paginate(stmt, page, page_size, db, artifact_dto)


@router.post("/artifacts", response_model=ArtifactOut, status_code=201)
def create_artifact(payload: ArtifactIn, db: Session = Depends(get_db), admin: User = Depends(get_admin_user)):
    item = Artifact(**payload.model_dump(exclude={"heritage_ids", "media_urls"}))
    if payload.heritage_ids is not None:
        item.heritages = _load_heritages(db, payload.heritage_ids)
    if payload.media_urls is not None:
        _sync_media(item, payload.media_urls)
    db.add(item)
    db.commit()
    db.refresh(item)
    return artifact_dto(item)


@router.put("/artifacts/{item_id}", response_model=ArtifactOut)
def update_artifact(
    item_id: str,
    payload: ArtifactIn,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    item = _get_or_404(db, Artifact, item_id)
    for key, value in payload.model_dump(exclude={"heritage_ids", "media_urls"}, exclude_unset=True).items():
        setattr(item, key, value)
    # heritage_ids 给了就整体替换，没给（None）保持原有关联不动
    if payload.heritage_ids is not None:
        item.heritages = _load_heritages(db, payload.heritage_ids)
    if payload.media_urls is not None:
        _sync_media(item, payload.media_urls)
    db.commit()
    db.refresh(item)
    return artifact_dto(item)


@router.delete("/artifacts/{item_id}", status_code=204)
def delete_artifact(item_id: str, db: Session = Depends(get_db), admin: User = Depends(get_admin_user)):
    db.delete(_get_or_404(db, Artifact, item_id))
    db.commit()


# ---- 传承人 CRUD ----


@router.get("/inheritors", response_model=InheritorAdminPage)
def list_inheritors(
    q: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    stmt = select(Inheritor).order_by(Inheritor.name)
    if q:
        stmt = stmt.where(Inheritor.name.ilike(f"%{q}%"))
    return paginate(stmt, page, page_size, db, admin_inheritor_dto)


@router.post("/inheritors", response_model=InheritorAdminOut, status_code=201)
def create_inheritor(payload: InheritorIn, db: Session = Depends(get_db), admin: User = Depends(get_admin_user)):
    _require_fk(db, Heritage, payload.heritage_id)
    item = Inheritor(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return admin_inheritor_dto(item)


@router.put("/inheritors/{item_id}", response_model=InheritorAdminOut)
def update_inheritor(
    item_id: str,
    payload: InheritorIn,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    item = _get_or_404(db, Inheritor, item_id)
    fields = payload.model_dump(exclude_unset=True)
    if "heritage_id" in fields:
        _require_fk(db, Heritage, fields["heritage_id"])
    for key, value in fields.items():
        setattr(item, key, value)
    db.commit()
    db.refresh(item)
    return admin_inheritor_dto(item)


@router.delete("/inheritors/{item_id}", status_code=204)
def delete_inheritor(item_id: str, db: Session = Depends(get_db), admin: User = Depends(get_admin_user)):
    db.delete(_get_or_404(db, Inheritor, item_id))
    db.commit()


# ---- 图片上传 ----


@router.post("/media", response_model=MediaOut)
async def upload_media(file: UploadFile, admin: User = Depends(get_admin_user)):
    ext = Path(file.filename or "").suffix.lower()
    # MIME 与扩展名双校验，任一不符即拒绝
    if ext not in _IMAGE_TYPES.get(file.content_type or "", set()):
        raise HTTPException(415, "Only jpg/png/webp images are allowed")
    data = await file.read()
    if len(data) > _MAX_UPLOAD_BYTES:
        raise HTTPException(413, "Image must be 5MB or smaller")
    media_dir = Path(settings.media_dir)
    media_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid4().hex}{ext}"
    (media_dir / filename).write_bytes(data)
    return MediaOut(url=f"/media/{filename}")


# ---- 账号管理（仅审核角色）----


@router.get("/users", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db), admin: User = Depends(get_reviewer_user)):
    return [UserOut.model_validate(u) for u in db.scalars(select(User).order_by(User.email)).all()]


@router.post("/users", response_model=UserOut, status_code=201)
def create_user(payload: UserIn, db: Session = Depends(get_db), admin: User = Depends(get_reviewer_user)):
    if db.scalar(select(func.count()).select_from(User).where(User.email == payload.email)):
        raise HTTPException(409, "Email already registered")
    item = User(
        email=payload.email,
        display_name=payload.display_name,
        password_hash=hash_password(payload.password),
        role=payload.role,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return UserOut.model_validate(item)


@router.delete("/users/{item_id}", status_code=204)
def delete_user(item_id: str, db: Session = Depends(get_db), admin: User = Depends(get_reviewer_user)):
    item = _get_or_404(db, User, item_id)
    if item.id == admin.id:
        raise HTTPException(400, "Cannot delete yourself")
    db.delete(item)
    db.commit()
