import os
from pathlib import Path

host = os.environ.get("HOST") or "0.0.0.0"
port = os.environ.get("PORT") or "3000"

bind = f"{host}:{port}"
workers = int(os.environ.get("GUNICORN_WORKERS") or "1")
worker_class = "gthread"
threads = int(os.environ.get("GUNICORN_THREADS") or "8")
timeout = int(os.environ.get("GUNICORN_TIMEOUT") or "60")
graceful_timeout = 30
keepalive = 5

if Path("/dev/shm").is_dir():
    worker_tmp_dir = "/dev/shm"

accesslog = "-"
errorlog = "-"
loglevel = os.environ.get("LOG_LEVEL") or "info"
