"""鉴权与限流：密码哈希、JWT 签发校验、登录与反馈提交的滑动窗口限流。"""

import hashlib
import hmac
import secrets
import time
from datetime import UTC, datetime, timedelta

import jwt
from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import User

# 密码哈希参数：pbkdf2_hmac(sha256) + 10 万次迭代 + 16 字节盐，存储格式为 salt$hash（均为 hex）
_PBKDF2_ITERATIONS = 100_000
_SALT_BYTES = 16

# 登录限流：同一客户端 IP 在滑动窗口内最多尝试 LOGIN_MAX_ATTEMPTS 次
LOGIN_WINDOW_SECONDS = 60
LOGIN_MAX_ATTEMPTS = 5
# 反馈提交限流：同一 IP 每窗口最多 FEEDBACK_MAX_ATTEMPTS 条，防垃圾数据
FEEDBACK_WINDOW_SECONDS = 600
FEEDBACK_MAX_ATTEMPTS = 10
_login_attempts: dict[str, list[float]] = {}
_feedback_attempts: dict[str, list[float]] = {}


def _check_rate_limit(store: dict[str, list[float]], key: str, max_attempts: int, window_seconds: int) -> None:
    """滑动窗口限流：窗口内超限抛 429，否则记录本次尝试。"""
    now = time.monotonic()
    attempts = [t for t in store.get(key, []) if now - t < window_seconds]
    if len(attempts) >= max_attempts:
        store[key] = attempts
        raise HTTPException(429, "Too many requests, try again later")
    attempts.append(now)
    store[key] = attempts


def check_login_rate_limit(ip: str) -> None:
    _check_rate_limit(_login_attempts, ip, LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_SECONDS)


def check_feedback_rate_limit(ip: str) -> None:
    _check_rate_limit(_feedback_attempts, ip, FEEDBACK_MAX_ATTEMPTS, FEEDBACK_WINDOW_SECONDS)


def hash_password(password: str) -> str:
    """生成 salt$hash 格式的密码哈希。"""
    salt = secrets.token_bytes(_SALT_BYTES)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, _PBKDF2_ITERATIONS)
    return f"{salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str | None) -> bool:
    """校验密码；存储格式异常或为空一律视为不匹配。"""
    if not stored:
        return False
    try:
        salt_hex, digest_hex = stored.split("$", 1)
        digest = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), _PBKDF2_ITERATIONS
        )
    except ValueError:
        return False
    return hmac.compare_digest(digest.hex(), digest_hex)


def create_access_token(user_id: str) -> str:
    """签发 HS256 JWT，payload 含 sub（用户 id）与 exp。"""
    now = datetime.now(UTC)
    payload = {"sub": user_id, "iat": now, "exp": now + timedelta(hours=settings.token_expire_hours)}
    return jwt.encode(payload, settings.secret_key, algorithm="HS256")


def get_admin_user(request: Request, db: Session = Depends(get_db)) -> User:
    """FastAPI 依赖：解析 Bearer token，未携带、无效、过期或用户不存在一律 401。"""
    scheme, _, token = request.headers.get("Authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(401, "Not authenticated")
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired token") from None
    user = db.get(User, str(payload.get("sub", "")))
    if not user:
        raise HTTPException(401, "Invalid or expired token")
    return user


def get_reviewer_user(user: User = Depends(get_admin_user)) -> User:
    """FastAPI 依赖：仅审核角色（reviewer）可用，否则 403。"""
    if user.role != "reviewer":
        raise HTTPException(403, "Reviewer role required")
    return user


def reset_rate_limits() -> None:
    """清空全部限流计数（测试用）。"""
    _login_attempts.clear()
    _feedback_attempts.clear()


__all__ = [
    "check_feedback_rate_limit",
    "check_login_rate_limit",
    "create_access_token",
    "get_admin_user",
    "get_reviewer_user",
    "hash_password",
    "reset_rate_limits",
    "verify_password",
]
