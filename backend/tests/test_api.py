"""API 集成测试。"""

from sqlalchemy import func, select

from app.auth import FEEDBACK_MAX_ATTEMPTS
from app.models import Artifact, Heritage, Inheritor, Region, StatsEvent
import seed as seed_module


def insert_sample_data(session_factory) -> None:
    """写入一条样本数据链：地区 ← 非遗 ← 传承人 + 文物。"""
    db = session_factory()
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


def test_lists_have_typed_public_fields_and_details_include_relations(client, session_factory):
    insert_sample_data(session_factory)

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
        "media",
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


def test_artifact_and_region_lists_and_search(client, session_factory):
    insert_sample_data(session_factory)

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


def test_feedback_validation_and_optional_fields(client):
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


def test_feedback_rate_limited(client):
    for _ in range(FEEDBACK_MAX_ATTEMPTS):
        assert client.post("/api/feedback", json={"message": "限流测试"}).status_code == 201
    assert client.post("/api/feedback", json={"message": "超限"}).status_code == 429


def test_stats_track_and_search_term_recorded(client, session_factory):
    assert client.post("/api/stats/track", json={"kind": "pageview", "value": "/"}).status_code == 204
    assert client.post("/api/stats/track", json={"kind": "pageview", "value": "/heritage"}).status_code == 204
    assert client.post("/api/stats/track", json={"kind": "search", "value": "伪造来源"}).status_code == 422
    assert client.post("/api/stats/track", json={"kind": "pageview", "value": ""}).status_code == 422

    client.get("/api/search", params={"q": " 青花 "})
    db = session_factory()
    events = db.scalars(select(StatsEvent)).all()
    db.close()
    assert sorted((e.kind, e.value) for e in events) == [("pageview", "/"), ("pageview", "/heritage"), ("search", "青花")]


def test_seed_is_repeatable(session_factory, monkeypatch):
    monkeypatch.setattr(seed_module, "SessionLocal", session_factory)

    seed_module.seed()
    db = session_factory()
    counts = [db.scalar(select(func.count()).select_from(model)) for model in (Region, Heritage, Artifact, Inheritor)]
    db.close()
    assert counts == [10, 10, 10, 10]

    seed_module.seed()
    db = session_factory()
    assert [db.scalar(select(func.count()).select_from(model)) for model in (Region, Heritage, Artifact, Inheritor)] == [10, 10, 10, 10]
    db.close()


def test_robots_and_sitemap(client, session_factory):
    insert_sample_data(session_factory)

    robots = client.get("/robots.txt")
    assert robots.status_code == 200
    assert "Disallow: /admin" in robots.text
    assert "Sitemap: http" in robots.text

    sitemap = client.get("/sitemap.xml")
    assert sitemap.status_code == 200
    assert sitemap.headers["content-type"].startswith("application/xml")
    assert "/heritage/heritage-test" in sitemap.text
    assert "/artifact/artifact-test" in sitemap.text
    assert "<lastmod>" in sitemap.text
