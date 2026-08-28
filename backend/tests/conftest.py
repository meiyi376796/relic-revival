"""共享 fixture：每个用例一座独立的内存库，用例间互不污染。"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.auth import reset_rate_limits
from app.database import Base, get_db
from app.main import app


@pytest.fixture()
def session_factory():
    """内存 SQLite 的 session 工厂，表结构已建好；用例结束随引擎销毁。"""
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    yield sessionmaker(bind=engine)
    engine.dispose()


@pytest.fixture()
def client(session_factory):
    """绑定当前用例内存库的 TestClient；限流计数一并重置，用例后摘掉 override。"""

    def override_db():
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_db
    reset_rate_limits()
    yield TestClient(app)
    app.dependency_overrides.pop(get_db, None)
