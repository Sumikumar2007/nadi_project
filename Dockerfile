# Stage 1: Build Vite/Tailwind/Monaco frontend bundle
FROM node:22-bookworm-slim AS frontend-builder

WORKDIR /app

COPY package.json ./
RUN npm install --no-audit --no-fund

COPY index.html vite.config.ts tsconfig.json ./
COPY public ./public
COPY src ./src

RUN npm run build

# Stage 2: Python 3.11 Flask + Gunicorn runtime
FROM python:3.11-slim-bookworm AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HOST=0.0.0.0 \
    PORT=3000 \
    DATABASE_PATH=/app/data/nadi.db

WORKDIR /app

# Install C/C++ compilers required by /api/execute (Practice compiler)
RUN apt-get update \
    && apt-get install -y --no-install-recommends gcc g++ libc6-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py gunicorn.conf.py .env.example ./
COPY backend ./backend
COPY --from=frontend-builder /app/dist ./dist

RUN useradd --create-home --uid 10001 appuser \
    && mkdir -p /app/data \
    && chown -R appuser:appuser /app

USER appuser

EXPOSE 3000

CMD ["gunicorn", "--config", "gunicorn.conf.py", "app:app"]
