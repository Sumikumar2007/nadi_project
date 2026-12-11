import hashlib
import re
import secrets
from datetime import datetime, timedelta, timezone
from functools import wraps
from typing import Any, Callable, Dict, Optional, Tuple
from flask import g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash
from .config import Config
from .models import (
    create_session,
    delete_session,
    get_user_by_session_token_hash,
)

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def normalize_email(raw_email: str) -> str:
    return (raw_email or "").strip().lower()


def is_valid_email(email: str) -> bool:
    return bool(email) and len(email) <= 160 and bool(EMAIL_RE.match(email))


def hash_password(password: str) -> str:
    return generate_password_hash(password, method="pbkdf2:sha256", salt_length=16)


def verify_password(password: str, password_hash: str) -> bool:
    if not password or not password_hash:
        return False
    return check_password_hash(password_hash, password)


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def issue_session_token(user_id: int) -> str:
    raw_token = secrets.token_urlsafe(32)
    token_digest = hash_token(raw_token)
    expires_at = (
        datetime.now(timezone.utc) + timedelta(days=Config.SESSION_TTL_DAYS)
    ).isoformat()
    create_session(token_digest, user_id, expires_at)
    return raw_token


def revoke_session_token(raw_token: Optional[str]) -> None:
    if not raw_token:
        return
    delete_session(hash_token(raw_token))


def extract_bearer_token() -> Optional[str]:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header:
        return None
    parts = auth_header.split(None, 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    token = parts[1].strip()
    return token or None


def get_authenticated_user() -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
    raw_token = extract_bearer_token()
    if not raw_token:
        return None, None
    user = get_user_by_session_token_hash(hash_token(raw_token))
    if user is None:
        return None, None
    return user, raw_token


def require_auth(fn: Callable[..., Any]) -> Callable[..., Any]:
    @wraps(fn)
    def wrapper(*args: Any, **kwargs: Any) -> Any:
        user, token = get_authenticated_user()
        if user is None:
            return (
                jsonify(
                    {
                        "status": "error",
                        "error": "Authentication required. Please sign in to your NADI Workspace.",
                    }
                ),
                401,
            )
        g.current_user = user
        g.auth_token = token
        return fn(*args, **kwargs)

    return wrapper
