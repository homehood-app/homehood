# Development image for the API. The source is mounted by compose.yaml,
# so this image holds only the toolchain.
FROM python:3.14-slim AS dev

COPY --from=ghcr.io/astral-sh/uv:0.14.0 /uv /uvx /bin/

ARG UID=1000
ARG GID=1000
RUN groupadd --gid "${GID}" app \
    && useradd --uid "${UID}" --gid "${GID}" --create-home app \
    && mkdir -p /opt/venv /opt/uv-cache \
    && chown app:app /opt/venv /opt/uv-cache

# Keep the virtual environment outside the mounted source.
ENV UV_PROJECT_ENVIRONMENT=/opt/venv \
    UV_CACHE_DIR=/opt/uv-cache \
    UV_LINK_MODE=copy \
    PYTHONUNBUFFERED=1

USER app
WORKDIR /app

EXPOSE 8000
CMD ["uv", "run", "fastapi", "dev", "src/main.py", "--host", "0.0.0.0", "--port", "8000"]
