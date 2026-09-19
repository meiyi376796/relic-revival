"""公开 API 路由。"""

from collections.abc import Callable
from typing import Any, TypeVar

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.auth import check_feedback_rate_limit
from app.database import get_db
from app.models import Artifact, Feedback, Heritage, Region, StatsEvent
from app.schemas import (
    ArtifactOut,
    ArtifactPage,
    FeedbackIn,
    FeedbackOut,
    HeritageOut,
    HeritagePage,
    RegionOut,
    RegionPage,
    SearchResult,
    StatsTrackIn,
)

router = APIRouter(prefix="/api", tags=["public"])

T = TypeVar("T")


def paginate(
    stmt: Any,
    page: int,
    page_size: int,
    db: Session,
    mapper: Callable[[Any], T],
) -> dict[str, Any]:
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((page - 1) * page_size).limit(page_size)).all()
    return {"page": page, "page_size": page_size, "total": total, "items": [mapper(row) for row in rows]}


def region_dto(item: Region) -> RegionOut:
    return RegionOut.model_validate(item)


def artifact_dto(item: Artifact) -> ArtifactOut:
    return ArtifactOut.model_validate(item)


def heritage_dto(item: Heritage) -> HeritageOut:
    return HeritageOut.model_validate(item)


@router.get("/heritages", response_model=HeritagePage)
def heritages(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100), db: Session = Depends(get_db)):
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
    return paginate(stmt, page, page_size, db, heritage_dto)


@router.get("/heritages/{item_id}", response_model=HeritageOut)
def heritage_detail(item_id: str, db: Session = Depends(get_db)):
    stmt = (
        select(Heritage)
        .options(
            selectinload(Heritage.region),
            selectinload(Heritage.inheritors),
            selectinload(Heritage.artifacts).selectinload(Artifact.heritages),
            selectinload(Heritage.media),
        )
        .where(Heritage.id == item_id)
    )
    item = db.scalar(stmt)
    if not item:
        raise HTTPException(404, "Heritage not found")
    return heritage_dto(item)


@router.get("/artifacts", response_model=ArtifactPage)
def artifacts(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100), db: Session = Depends(get_db)):
    stmt = (
        select(Artifact)
        .options(selectinload(Artifact.heritages), selectinload(Artifact.media))
        .order_by(Artifact.name)
    )
    return paginate(stmt, page, page_size, db, artifact_dto)


@router.get("/artifacts/{item_id}", response_model=ArtifactOut)
def artifact_detail(item_id: str, db: Session = Depends(get_db)):
    item = db.scalar(
        select(Artifact)
        .options(selectinload(Artifact.heritages), selectinload(Artifact.media))
        .where(Artifact.id == item_id)
    )
    if not item:
        raise HTTPException(404, "Artifact not found")
    return artifact_dto(item)


@router.get("/regions", response_model=RegionPage)
def regions(page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=100), db: Session = Depends(get_db)):
    return paginate(select(Region).order_by(Region.name), page, page_size, db, region_dto)


@router.get("/search", response_model=SearchResult)
def search(
    q: str = Query(min_length=1),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    like = f"%{q}%"
    heritage_cond = or_(
        Heritage.name.ilike(like),
        Heritage.description.ilike(like),
        Heritage.era.ilike(like),
        Heritage.category.ilike(like),
    )
    artifact_cond = or_(
        Artifact.name.ilike(like),
        Artifact.description.ilike(like),
        Artifact.era.ilike(like),
        Artifact.category.ilike(like),
    )
    heritage_stmt = (
        select(Heritage)
        .options(
            selectinload(Heritage.region),
            selectinload(Heritage.inheritors),
            selectinload(Heritage.artifacts).selectinload(Artifact.heritages),
            selectinload(Heritage.media),
        )
        .where(heritage_cond)
        .order_by(Heritage.name)
    )
    artifact_stmt = (
        select(Artifact)
        .options(selectinload(Artifact.heritages), selectinload(Artifact.media))
        .where(artifact_cond)
        .order_by(Artifact.name)
    )
    # 检索词落库，供后台热词统计
    term = q.strip()
    if term:
        db.add(StatsEvent(kind="search", value=term[:255]))
        db.commit()
    return {
        "heritages": paginate(heritage_stmt, page, page_size, db, heritage_dto),
        "artifacts": paginate(artifact_stmt, page, page_size, db, artifact_dto),
    }


@router.post("/feedback", response_model=FeedbackOut, status_code=201)
def feedback(payload: FeedbackIn, request: Request, db: Session = Depends(get_db)):
    client_ip = request.client.host if request.client else "unknown"
    check_feedback_rate_limit(client_ip)
    item = Feedback(**payload.model_dump(), status="pending", source="public API")
    db.add(item)
    db.commit()
    db.refresh(item)
    return FeedbackOut.model_validate(item)


@router.post("/stats/track", status_code=204)
def track_stats(payload: StatsTrackIn, db: Session = Depends(get_db)):
    db.add(StatsEvent(kind=payload.kind, value=payload.value))
    db.commit()
