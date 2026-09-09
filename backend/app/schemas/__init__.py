"""Pydantic API 模型。"""

from datetime import datetime
from typing import Generic, Literal, TypeVar

from pydantic import BaseModel, ConfigDict, Field


class APIModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


T = TypeVar("T")


class Page(BaseModel, Generic[T]):
    page: int
    page_size: int
    total: int
    items: list[T]


class RegionOut(APIModel):
    id: str
    name: str
    code: str | None = None
    description: str | None = None
    longitude: float | None = None
    latitude: float | None = None
    level: str | None = None
    status: str


class InheritorOut(APIModel):
    id: str
    name: str
    bio: str | None = None
    avatar: str | None = None
    status: str


class HeritageBrief(APIModel):
    """非遗精简信息，用于文物详情的回链，避免与完整非遗递归。"""

    id: str
    name: str
    category: str | None = None
    era: str | None = None
    status: str


class MediaOut(APIModel):
    url: str


class ArtifactOut(APIModel):
    id: str
    name: str
    era: str | None = None
    category: str | None = None
    description: str | None = None
    unearthed_from: str | None = None
    current_location: str | None = None
    story: str | None = None
    cover_image: str | None = None
    status: str
    heritages: list[HeritageBrief]
    media: list[MediaOut]


class HeritageOut(APIModel):
    id: str
    name: str
    category: str | None = None
    description: str | None = None
    era: str | None = None
    contemporary: str | None = None
    cover_image: str | None = None
    sort: int = 0
    status: str
    region: RegionOut | None = None
    inheritors: list[InheritorOut]
    artifacts: list[ArtifactOut]
    media: list[MediaOut]


class HeritagePage(Page[HeritageOut]):
    pass


class ArtifactPage(Page[ArtifactOut]):
    pass


class RegionPage(Page[RegionOut]):
    pass


class SearchResult(APIModel):
    heritages: HeritagePage
    artifacts: ArtifactPage


class FeedbackCreate(BaseModel):
    message: str = Field(min_length=1, max_length=5000)
    email: str | None = None
    feedback_type: str | None = None
    contact: str | None = None
    attachment: str | None = None
    target_type: str | None = None
    target_id: str | None = None


class FeedbackOut(APIModel):
    id: str
    message: str
    email: str | None = None
    feedback_type: str | None = None
    contact: str | None = None
    attachment: str | None = None
    target_type: str | None = None
    target_id: str | None = None
    status: str
    created_at: datetime


class StatsTrackIn(BaseModel):
    """公开站访问打点，value 为页面路径。"""

    kind: Literal["pageview"]
    value: str = Field(min_length=1, max_length=255)


# ---- 管理后台 ----


class LoginIn(BaseModel):
    email: str
    password: str


class TokenOut(BaseModel):
    token: str
    expires_in: int  # 秒
    role: str  # editor / reviewer，前端按角色显隐


class UserIn(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    display_name: str | None = None
    password: str = Field(min_length=8, max_length=128)
    role: Literal["editor", "reviewer"] = "editor"


class UserOut(APIModel):
    id: str
    email: str
    display_name: str | None = None
    role: str
    created_at: datetime


class FeedbackStatusIn(BaseModel):
    """反馈状态流转，仅允许四种合法值。"""

    status: Literal["pending", "adopted", "replied", "ignored"]


class FeedbackPage(Page[FeedbackOut]):
    pass


class RegionIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    code: str | None = None
    description: str | None = None
    longitude: float | None = None
    latitude: float | None = None
    level: str | None = None
    status: str = "demo"


class HeritageIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    category: str | None = None
    description: str | None = None
    era: str | None = None
    contemporary: str | None = None
    cover_image: str | None = None
    sort: int = 0
    status: str = "demo"
    region_id: str | None = None
    # 多对多关联：给了就整体替换，没给（None）保持原状
    artifact_ids: list[str] | None = None
    # 图集地址列表：语义同上
    media_urls: list[str] | None = None


class InheritorIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    bio: str | None = None
    avatar: str | None = None
    status: str = "demo"
    heritage_id: str


class InheritorAdminOut(InheritorOut):
    """后台传承人信息，比公开版多所属非遗 id。"""

    heritage_id: str


class InheritorAdminPage(Page[InheritorAdminOut]):
    pass


class ArtifactIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    era: str | None = None
    category: str | None = None
    description: str | None = None
    unearthed_from: str | None = None
    current_location: str | None = None
    story: str | None = None
    cover_image: str | None = None
    status: str = "demo"
    # 多对多关联：给了就整体替换，没给（None）保持原状
    heritage_ids: list[str] | None = None
    # 图集地址列表：语义同上
    media_urls: list[str] | None = None


class TrafficDayOut(BaseModel):
    date: str  # YYYY-MM-DD，按 UTC 日切分
    count: int


class TopTermOut(BaseModel):
    term: str
    count: int


class AdminTrafficOut(BaseModel):
    pv_today: int
    pv_total: int
    pv_by_day: list[TrafficDayOut]
    top_terms: list[TopTermOut]
