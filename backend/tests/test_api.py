"""API 集成测试。"""

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, delete, func, select
from sqlalchemy.pool import StaticPool
from sqlalchemy.orm import sessionmaker

import seed as seed_module
from app.database import Base, get_db
from app.main import app
from app.models import (
    Artifact,
    Heritage,
    Inheritor,
    Region,
    artifact_tags,
    heritage_artifacts,
    heritage_tags,
)

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
TestingSession = sessionmaker(bind=engine)
Base.metadata.create_all(engine)


def override_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_db
client = TestClient(app)


def test_lists_have_typed_public_fields_and_details_include_relations():
    db = TestingSession()
    region = Region(
        id="region-test",
        name="测试地区",
        code="TEST",
        status="demo",
        longitude=116.4,
        latitude=39.9,
        level="省",
    )
    heritage = Heritage(
        id="heritage-test",
        name="测试非遗",
        description="可搜索内容",
        status="demo",
        era="清代",
        contemporary="当代仍在传承",
        cover_image="/media/heritage.jpg",
        sort=1,
        region=region,
    )
    heritage.inheritors.append(
        Inheritor(
            id="inheritor-test",
            name="测试传承人",
            bio="传承简介",
            status="demo",
            avatar="/media/avatar.jpg",
        )
    )
    heritage.artifacts.append(
        Artifact(
            id="artifact-test",
            name="测试文物",
            era="明代",
            description="文物简介",
            status="demo",
            category="瓷器",
            unearthed_from="景德镇",
            current_location="故宫博物院",
            story="出土与流转的故事",
            cover_image="/media/artifact.jpg",
        )
    )
    db.add(heritage)
    db.commit()
    db.close()

    response = client.get("/api/heritages")
    assert response.status_code == 200
    item = response.json()["items"][0]
    assert set(item) == {
        "id",
        "name",
        "category",
        "description",
        "era",
        "contemporary",
        "cover_image",
        "sort",
        "status",
        "region",
        "inheritors",
        "artifacts",
    }
    assert item["era"] == "清代"
    assert item["contemporary"] == "当代仍在传承"
    assert item["cover_image"] == "/media/heritage.jpg"
    assert item["sort"] == 1
    assert "_sa_instance_state" not in item

    detail = client.get("/api/heritages/heritage-test")
    assert detail.status_code == 200
    assert detail.json()["region"]["code"] == "TEST"
    assert detail.json()["region"]["longitude"] == 116.4
    assert detail.json()["region"]["latitude"] == 39.9
    assert detail.json()["region"]["level"] == "省"
    assert detail.json()["inheritors"][0]["name"] == "测试传承人"
    assert detail.json()["inheritors"][0]["avatar"] == "/media/avatar.jpg"
    artifact = detail.json()["artifacts"][0]
    assert artifact["era"] == "明代"
    assert artifact["category"] == "瓷器"
    assert artifact["unearthed_from"] == "景德镇"
    assert artifact["current_location"] == "故宫博物院"
    assert artifact["story"] == "出土与流转的故事"
    assert artifact["cover_image"] == "/media/artifact.jpg"
    assert artifact["heritages"][0]["name"] == "测试非遗"


def test_artifact_and_region_lists_and_search():
    artifacts = client.get("/api/artifacts").json()["items"]
    assert artifacts[0]["era"] == "明代"
    assert artifacts[0]["cover_image"] == "/media/artifact.jpg"
    assert artifacts[0]["heritages"][0]["name"] == "测试非遗"
    regions = client.get("/api/regions").json()["items"]
    assert regions[0]["code"] == "TEST"
    assert regions[0]["longitude"] == 116.4
    assert regions[0]["latitude"] == 39.9
    assert regions[0]["level"] == "省"
    result = client.get("/api/search", params={"q": "可搜索"})
    assert result.status_code == 200
    assert result.json()["heritages"]["items"][0]["name"] == "测试非遗"
    assert result.json()["artifacts"]["total"] == 0


def test_feedback_validation_and_optional_fields():
    response = client.post(
        "/api/feedback",
        json={
            "message": "建议补充来源",
            "feedback_type": "建议",
            "contact": "reader@example.com",
            "attachment": "/uploads/ref.jpg",
        },
    )
    assert response.status_code == 201
    body = response.json()
    assert body["feedback_type"] == "建议"
    assert body["contact"] == "reader@example.com"
    assert body["attachment"] == "/uploads/ref.jpg"
    assert client.post("/api/feedback", json={"message": ""}).status_code == 422


def test_seed_is_repeatable():
    seed_module.SessionLocal = TestingSession
    db = TestingSession()
    db.execute(delete(heritage_artifacts))
    db.execute(delete(heritage_tags))
    db.execute(delete(artifact_tags))
    for model in (Inheritor, Heritage, Artifact, Region):
        db.execute(delete(model))
    db.commit()
    db.close()

    seed_module.seed()
    db = TestingSession()
    counts = [db.scalar(select(func.count()).select_from(model)) for model in (Region, Heritage, Artifact, Inheritor)]
    db.close()
    assert counts == [10, 10, 10, 10]

    seed_module.seed()
    db = TestingSession()
    assert [db.scalar(select(func.count()).select_from(model)) for model in (Region, Heritage, Artifact, Inheritor)] == [10, 10, 10, 10]
    db.close()
