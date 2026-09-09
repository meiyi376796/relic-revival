"""SQLAlchemy 领域模型。"""

from datetime import UTC, datetime
from uuid import uuid4

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Table, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def now() -> datetime:
    return datetime.now(UTC)


def pk() -> str:
    return str(uuid4())


heritage_tags = Table(
    "heritage_tags", Base.metadata,
    Column("heritage_id", ForeignKey("heritages.id", ondelete="CASCADE"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True),
)
artifact_tags = Table(
    "artifact_tags", Base.metadata,
    Column("artifact_id", ForeignKey("artifacts.id", ondelete="CASCADE"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True),
)
heritage_artifacts = Table(
    "heritage_artifacts", Base.metadata,
    Column("heritage_id", ForeignKey("heritages.id", ondelete="CASCADE"), primary_key=True),
    Column("artifact_id", ForeignKey("artifacts.id", ondelete="CASCADE"), primary_key=True),
)


class Timestamped:
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=pk)
    source: Mapped[str | None] = mapped_column(Text)
    license: Mapped[str | None] = mapped_column(String(255))
    status: Mapped[str] = mapped_column(String(32), default="demo", server_default="demo", index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=now, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=now, onupdate=now, server_default=func.now(), nullable=False
    )


class Region(Timestamped, Base):
    __tablename__ = "regions"
    name: Mapped[str] = mapped_column(String(120), index=True)
    code: Mapped[str | None] = mapped_column(String(32), unique=True)
    description: Mapped[str | None] = mapped_column(Text)
    longitude: Mapped[float | None] = mapped_column(Float)
    latitude: Mapped[float | None] = mapped_column(Float)
    level: Mapped[str | None] = mapped_column(String(16))
    heritages: Mapped[list["Heritage"]] = relationship(back_populates="region")


class Heritage(Timestamped, Base):
    __tablename__ = "heritages"
    name: Mapped[str] = mapped_column(String(200), index=True)
    category: Mapped[str | None] = mapped_column(String(120))
    description: Mapped[str | None] = mapped_column(Text)
    era: Mapped[str | None] = mapped_column(String(120))
    contemporary: Mapped[str | None] = mapped_column(Text)
    cover_image: Mapped[str | None] = mapped_column(String(255))
    sort: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    region_id: Mapped[str | None] = mapped_column(ForeignKey("regions.id"))
    region: Mapped[Region | None] = relationship(back_populates="heritages")
    inheritors: Mapped[list["Inheritor"]] = relationship(back_populates="heritage", cascade="all, delete-orphan")
    artifacts: Mapped[list["Artifact"]] = relationship(secondary=heritage_artifacts, back_populates="heritages")
    media: Mapped[list["Media"]] = relationship(back_populates="heritage", cascade="all, delete-orphan", order_by="Media.sort")
    tags: Mapped[list["Tag"]] = relationship(secondary=heritage_tags, back_populates="heritages")


class Inheritor(Timestamped, Base):
    __tablename__ = "inheritors"
    name: Mapped[str] = mapped_column(String(120))
    bio: Mapped[str | None] = mapped_column(Text)
    avatar: Mapped[str | None] = mapped_column(String(255))
    heritage_id: Mapped[str] = mapped_column(ForeignKey("heritages.id", ondelete="CASCADE"))
    heritage: Mapped[Heritage] = relationship(back_populates="inheritors")


class Artifact(Timestamped, Base):
    __tablename__ = "artifacts"
    name: Mapped[str] = mapped_column(String(200), index=True)
    era: Mapped[str | None] = mapped_column(String(120))
    category: Mapped[str | None] = mapped_column(String(120))
    description: Mapped[str | None] = mapped_column(Text)
    unearthed_from: Mapped[str | None] = mapped_column(String(255))
    current_location: Mapped[str | None] = mapped_column(String(255))
    story: Mapped[str | None] = mapped_column(Text)
    cover_image: Mapped[str | None] = mapped_column(String(255))
    heritages: Mapped[list[Heritage]] = relationship(secondary=heritage_artifacts, back_populates="artifacts")
    media: Mapped[list["Media"]] = relationship(back_populates="artifact", cascade="all, delete-orphan", order_by="Media.sort")
    tags: Mapped[list["Tag"]] = relationship(secondary=artifact_tags, back_populates="artifacts")


class Media(Timestamped, Base):
    __tablename__ = "media"
    url: Mapped[str | None] = mapped_column(Text)
    alt_text: Mapped[str | None] = mapped_column(String(255))
    media_type: Mapped[str | None] = mapped_column(String(32))
    sort: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    heritage_id: Mapped[str | None] = mapped_column(ForeignKey("heritages.id", ondelete="CASCADE"))
    artifact_id: Mapped[str | None] = mapped_column(ForeignKey("artifacts.id", ondelete="CASCADE"))
    heritage: Mapped[Heritage | None] = relationship(back_populates="media")
    artifact: Mapped[Artifact | None] = relationship(back_populates="media")


class Feedback(Timestamped, Base):
    __tablename__ = "feedback"
    message: Mapped[str] = mapped_column(Text)
    email: Mapped[str | None] = mapped_column(String(255))
    feedback_type: Mapped[str | None] = mapped_column(String(32))
    contact: Mapped[str | None] = mapped_column(String(255))
    attachment: Mapped[str | None] = mapped_column(String(255))
    target_type: Mapped[str | None] = mapped_column(String(32))
    target_id: Mapped[str | None] = mapped_column(String(36))


class StatsEvent(Base):
    """站点统计事件：页面访问（pageview）与检索词（search），只追加不更新。"""

    __tablename__ = "stats_events"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=pk)
    kind: Mapped[str] = mapped_column(String(16), index=True)
    value: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=now, server_default=func.now(), nullable=False, index=True
    )


class User(Timestamped, Base):
    __tablename__ = "users"
    email: Mapped[str] = mapped_column(String(255), unique=True)
    display_name: Mapped[str | None] = mapped_column(String(120))
    password_hash: Mapped[str | None] = mapped_column(String(255))
    # 后台角色：editor 管内容，reviewer 另有反馈流转与账号管理
    role: Mapped[str] = mapped_column(String(16), default="editor", server_default="editor")


class Tag(Timestamped, Base):
    __tablename__ = "tags"
    name: Mapped[str] = mapped_column(String(80), unique=True)
    heritages: Mapped[list[Heritage]] = relationship(secondary=heritage_tags, back_populates="tags")
    artifacts: Mapped[list[Artifact]] = relationship(secondary=artifact_tags, back_populates="tags")


__all__ = ["Artifact", "Feedback", "Heritage", "Inheritor", "Media", "Region", "StatsEvent", "Tag", "User"]
