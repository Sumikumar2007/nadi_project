import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

_RUNTIME_SECRET_KEY = secrets.token_hex(32)


def get_database_path() -> Path:
    raw = os.environ.get("DATABASE_PATH", "data/nadi.db").strip() or "data/nadi.db"
    candidate = Path(raw)
    if not candidate.is_absolute():
        candidate = BASE_DIR / candidate
    return candidate.resolve()


class Config:
    BASE_DIR = BASE_DIR
    DIST_DIR = (BASE_DIR / "dist").resolve()
    DATABASE_PATH = get_database_path()
    SECRET_KEY = os.environ.get("FLASK_SECRET_KEY") or _RUNTIME_SECRET_KEY
    PORT = int(os.environ.get("PORT") or "3000")
    HOST = os.environ.get("HOST") or "0.0.0.0"
    GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
    APP_URL = os.environ.get("APP_URL", "")
    SESSION_TTL_DAYS = 7

    # Code execution safety limits
    MAX_CODE_CHARS = 100_000
    MAX_STDIN_CHARS = 50_000
    MAX_OUTPUT_BYTES = 512 * 1024
    COMPILE_TIMEOUT_SEC = 10
    RUN_TIMEOUT_SEC = 5
