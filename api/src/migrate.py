"""Migrations entrypoint: `python -m src.migrate` applies all pending Alembic migrations."""

from pathlib import Path

from alembic import command
from alembic.config import Config

from src.core.logging import get_logger, setup_logging

ALEMBIC_INI = Path(__file__).resolve().parent.parent / "alembic.ini"

logger = get_logger(__name__)


def run_migrations(revision: str = "head") -> None:
    logger.info("Applying migrations up to %s", revision)
    command.upgrade(Config(str(ALEMBIC_INI)), revision)
    logger.info("Migrations applied")


if __name__ == "__main__":
    setup_logging()
    run_migrations()
