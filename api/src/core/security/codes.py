"""The codes a person types, such as the ones sent by email."""

import secrets
from uuid import UUID

from src.core.security.hashes import keyed_hash


def create_code() -> str:
    """Create a code of 6 digits, to be typed by a person."""
    return f"{secrets.randbelow(1_000_000):06}"


def hash_code(code: str, *, owner_id: UUID) -> str:
    return keyed_hash("code", str(owner_id), code)
