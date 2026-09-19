"""管理后台 API 集成测试。"""

import base64

import pytest

from app.auth import hash_password
from app.config import settings
from app.models import User

ADMIN_EMAIL = "admin@example.com"
ADMIN_PASSWORD = "secret123"

# 标准 1x1 透明 PNG
PNG_1X1 = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
)


@pytest.fixture(autouse=True)
def admin_user(session_factory):
    """每个用例一座新库，审核账号随之各建一次。"""
    db = session_factory()
    db.add(User(email=ADMIN_EMAIL, display_name="管理员", password_hash=hash_password(ADMIN_PASSWORD), role="reviewer"))
    db.commit()
    db.close()


def login(client) -> str:
    response = client.post("/api/admin/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert response.status_code == 200
    return response.json()["token"]


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_login_success_returns_token(client):
    response = client.post("/api/admin/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert response.status_code == 200
    body = response.json()
    assert body["token"]
    assert body["expires_in"] == settings.token_expire_hours * 3600


def test_login_wrong_password_or_unknown_email_401(client):
    assert client.post("/api/admin/login", json={"email": ADMIN_EMAIL, "password": "wrong"}).status_code == 401
    assert client.post("/api/admin/login", json={"email": "nobody@example.com", "password": "x"}).status_code == 401


def test_login_rate_limited_after_five_attempts(client):
    for _ in range(5):
        assert client.post("/api/admin/login", json={"email": ADMIN_EMAIL, "password": "wrong"}).status_code == 401
    assert client.post("/api/admin/login", json={"email": ADMIN_EMAIL, "password": "wrong"}).status_code == 429


def test_admin_endpoints_require_token(client):
    assert client.get("/api/admin/feedback").status_code == 401
    assert client.get("/api/admin/feedback", headers={"Authorization": "Bearer garbage"}).status_code == 401


def test_stats_traffic_aggregation(client):
    assert client.get("/api/admin/stats/traffic").status_code == 401

    client.post("/api/stats/track", json={"kind": "pageview", "value": "/"})
    client.post("/api/stats/track", json={"kind": "pageview", "value": "/about"})
    client.get("/api/search", params={"q": "青花"})
    client.get("/api/search", params={"q": "青花"})
    client.get("/api/search", params={"q": "敦煌"})

    token = login(client)
    traffic = client.get("/api/admin/stats/traffic", headers=auth(token))
    assert traffic.status_code == 200
    body = traffic.json()
    assert body["pv_total"] == 2
    assert body["pv_today"] == 2
    assert len(body["pv_by_day"]) == 7
    assert body["pv_by_day"][-1]["count"] == 2
    assert sum(d["count"] for d in body["pv_by_day"]) == 2
    assert body["top_terms"] == [{"term": "青花", "count": 2}, {"term": "敦煌", "count": 1}]


def test_role_permissions(client):
    reviewer_token = login(client)

    created = client.post(
        "/api/admin/users",
        json={"email": "ed@example.com", "display_name": "编辑", "password": "editor123", "role": "editor"},
        headers=auth(reviewer_token),
    )
    assert created.status_code == 201
    assert created.json()["role"] == "editor"
    editor_id = created.json()["id"]

    ed = client.post("/api/admin/login", json={"email": "ed@example.com", "password": "editor123"})
    assert ed.status_code == 200
    assert ed.json()["role"] == "editor"
    editor_token = ed.json()["token"]

    # 编辑可做内容 CRUD、可读反馈
    assert client.post("/api/admin/regions", json={"name": "编辑测试省"}, headers=auth(editor_token)).status_code == 201
    assert client.get("/api/admin/feedback", headers=auth(editor_token)).status_code == 200

    # 反馈流转与账号管理仅审核角色
    fb_id = client.post("/api/feedback", json={"message": "角色测试"}).json()["id"]
    assert client.put(f"/api/admin/feedback/{fb_id}", json={"status": "adopted"}, headers=auth(editor_token)).status_code == 403
    assert client.put(f"/api/admin/feedback/{fb_id}", json={"status": "adopted"}, headers=auth(reviewer_token)).status_code == 200
    assert client.get("/api/admin/users", headers=auth(editor_token)).status_code == 403
    dup = client.post(
        "/api/admin/users",
        json={"email": "ed@example.com", "password": "editor123", "role": "editor"},
        headers=auth(reviewer_token),
    )
    assert dup.status_code == 409

    # 不能删除自己；删除编辑账号后其 token 立即失效
    reviewer_id = next(u["id"] for u in client.get("/api/admin/users", headers=auth(reviewer_token)).json() if u["email"] == ADMIN_EMAIL)
    assert client.delete(f"/api/admin/users/{reviewer_id}", headers=auth(reviewer_token)).status_code == 400
    assert client.delete(f"/api/admin/users/{editor_id}", headers=auth(reviewer_token)).status_code == 204
    assert client.get("/api/admin/feedback", headers=auth(editor_token)).status_code == 401


def test_feedback_status_flow(client):
    created = client.post("/api/feedback", json={"message": "后台可见性测试", "feedback_type": "建议"})
    assert created.status_code == 201
    feedback_id = created.json()["id"]
    assert created.json()["status"] == "pending"

    token = login(client)
    updated = client.put(f"/api/admin/feedback/{feedback_id}", json={"status": "adopted"}, headers=auth(token))
    assert updated.status_code == 200
    assert updated.json()["status"] == "adopted"

    listed = client.get("/api/admin/feedback", params={"status": "adopted"}, headers=auth(token))
    assert listed.status_code == 200
    assert any(item["id"] == feedback_id for item in listed.json()["items"])

    assert client.put(f"/api/admin/feedback/{feedback_id}", json={"status": "nonsense"}, headers=auth(token)).status_code == 422
    assert client.put("/api/admin/feedback/missing", json={"status": "adopted"}, headers=auth(token)).status_code == 404


def test_heritage_crud_and_artifact_association_replacement(client):
    token = login(client)

    region = client.post("/api/admin/regions", json={"name": "测试省", "code": "TP", "level": "省"}, headers=auth(token))
    assert region.status_code == 201
    region_id = region.json()["id"]

    artifact_a = client.post("/api/admin/artifacts", json={"name": "文物甲"}, headers=auth(token)).json()["id"]
    artifact_b = client.post("/api/admin/artifacts", json={"name": "文物乙"}, headers=auth(token)).json()["id"]

    created = client.post(
        "/api/admin/heritages",
        json={"name": "测试技艺", "category": "传统技艺", "description": "一段简介", "region_id": region_id, "artifact_ids": [artifact_a]},
        headers=auth(token),
    )
    assert created.status_code == 201
    heritage_id = created.json()["id"]
    assert created.json()["region"]["id"] == region_id
    assert [a["name"] for a in created.json()["artifacts"]] == ["文物甲"]

    searched = client.get("/api/admin/heritages", params={"q": "测试技"}, headers=auth(token)).json()
    assert searched["total"] == 1
    assert client.get("/api/admin/heritages", params={"q": "不存在"}, headers=auth(token)).json()["total"] == 0

    # PUT 不给 artifact_ids：关联保持不变
    updated = client.put(
        f"/api/admin/heritages/{heritage_id}",
        json={"name": "测试技艺·改", "region_id": region_id},
        headers=auth(token),
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "测试技艺·改"
    assert [a["name"] for a in updated.json()["artifacts"]] == ["文物甲"]
    # 未提交的字段保持原值，不被默认值覆盖
    assert updated.json()["description"] == "一段简介"
    assert updated.json()["category"] == "传统技艺"

    # PUT 给 artifact_ids：整体替换，反向关联同步生效
    replaced = client.put(
        f"/api/admin/heritages/{heritage_id}",
        json={"name": "测试技艺·改", "region_id": region_id, "artifact_ids": [artifact_b]},
        headers=auth(token),
    )
    assert [a["name"] for a in replaced.json()["artifacts"]] == ["文物乙"]
    artifact_b_detail = client.get(f"/api/artifacts/{artifact_b}").json()
    assert [h["name"] for h in artifact_b_detail["heritages"]] == ["测试技艺·改"]

    assert client.delete(f"/api/admin/heritages/{heritage_id}", headers=auth(token)).status_code == 204
    assert client.delete(f"/api/admin/heritages/{heritage_id}", headers=auth(token)).status_code == 404


def test_media_urls_sync_and_public_detail(client):
    token = login(client)

    created = client.post(
        "/api/admin/heritages",
        json={"name": "带图技艺", "media_urls": ["/media/a.jpg", "/media/b.jpg"]},
        headers=auth(token),
    )
    assert created.status_code == 201
    heritage_id = created.json()["id"]
    assert [m["url"] for m in created.json()["media"]] == ["/media/a.jpg", "/media/b.jpg"]

    # PUT 不给 media_urls：图集保持不变
    unchanged = client.put(f"/api/admin/heritages/{heritage_id}", json={"name": "带图技艺"}, headers=auth(token))
    assert [m["url"] for m in unchanged.json()["media"]] == ["/media/a.jpg", "/media/b.jpg"]

    # PUT 给 media_urls：按列表对齐（删 a、留 b、新增 c），顺序以列表为准
    synced = client.put(
        f"/api/admin/heritages/{heritage_id}",
        json={"name": "带图技艺", "media_urls": ["/media/c.jpg", "/media/b.jpg"]},
        headers=auth(token),
    )
    assert [m["url"] for m in synced.json()["media"]] == ["/media/c.jpg", "/media/b.jpg"]

    # 公开详情页透出同一图集
    public = client.get(f"/api/heritages/{heritage_id}").json()
    assert [m["url"] for m in public["media"]] == ["/media/c.jpg", "/media/b.jpg"]

    # 文物走同一挂载逻辑
    artifact = client.post("/api/admin/artifacts", json={"name": "带图文物", "media_urls": ["/media/x.jpg"]}, headers=auth(token))
    assert [m["url"] for m in artifact.json()["media"]] == ["/media/x.jpg"]
    assert client.get(f"/api/artifacts/{artifact.json()['id']}").json()["media"][0]["url"] == "/media/x.jpg"


def test_inheritor_crud_roundtrip(client):
    token = login(client)
    heritage_id = client.post("/api/admin/heritages", json={"name": "传承所属非遗"}, headers=auth(token)).json()["id"]

    created = client.post(
        "/api/admin/inheritors",
        json={"name": "测试传承人", "bio": "简介", "heritage_id": heritage_id},
        headers=auth(token),
    )
    assert created.status_code == 201
    inheritor_id = created.json()["id"]
    assert created.json()["heritage_id"] == heritage_id

    updated = client.put(
        f"/api/admin/inheritors/{inheritor_id}",
        json={"name": "测试传承人·改", "heritage_id": heritage_id},
        headers=auth(token),
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "测试传承人·改"

    assert client.delete(f"/api/admin/inheritors/{inheritor_id}", headers=auth(token)).status_code == 204
    assert client.put(
        f"/api/admin/inheritors/{inheritor_id}",
        json={"name": "不存在", "heritage_id": heritage_id},
        headers=auth(token),
    ).status_code == 404


def test_create_rejects_dangling_foreign_keys(client):
    token = login(client)
    # 请求体里的外键指向不存在的资源时返回 422，而不是数据库外键错误的 500
    bad_heritage = client.post(
        "/api/admin/heritages",
        json={"name": "孤儿非遗", "region_id": "no-such-region"},
        headers=auth(token),
    )
    assert bad_heritage.status_code == 422
    bad_inheritor = client.post(
        "/api/admin/inheritors",
        json={"name": "孤儿传承人", "heritage_id": "no-such-heritage"},
        headers=auth(token),
    )
    assert bad_inheritor.status_code == 422


def test_media_upload_validation(client, tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "media_dir", str(tmp_path))
    token = login(client)

    # 伪装成图片的 .txt：扩展名与 MIME 对不上，拒绝
    disguised = client.post(
        "/api/admin/media",
        files={"file": ("evil.txt", b"not an image", "image/png")},
        headers=auth(token),
    )
    assert disguised.status_code == 415
    # 扩展名合法但 MIME 不符，同样拒绝
    wrong_mime = client.post(
        "/api/admin/media",
        files={"file": ("pixel.png", b"not an image", "text/plain")},
        headers=auth(token),
    )
    assert wrong_mime.status_code == 415

    ok = client.post(
        "/api/admin/media",
        files={"file": ("pixel.png", PNG_1X1, "image/png")},
        headers=auth(token),
    )
    assert ok.status_code == 200
    url = ok.json()["url"]
    assert url.startswith("/media/") and url.endswith(".png")
    assert (tmp_path / url.removeprefix("/media/")).read_bytes() == PNG_1X1

    too_big = client.post(
        "/api/admin/media",
        files={"file": ("big.png", b"\x89PNG" + b"0" * (5 * 1024 * 1024), "image/png")},
        headers=auth(token),
    )
    assert too_big.status_code == 413
