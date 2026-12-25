"""The tokens of a device that is signed in."""

import hashlib
import secrets
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from uuid import UUID

import jwt

from src.core.config import settings
from src.core.security.hashes import keyed_hash

ACCESS_TOKEN_LIFETIME = timedelta(minutes=10)
ACCESS_TOKEN_ALGORITHM = "HS256"


@dataclass(frozen=True)
class AccessToken:
    account_id: UUID
    session_id: UUID
    # When the account has a PIN on the device: the opening the token belongs to, and ends with.
    opening_id: UUID | None = None


def create_access_token(token: AccessToken) -> str:
    now = datetime.now(UTC)
    claims = {
        "sub": str(token.account_id),
        "sid": str(token.session_id),
        "iat": now,
        "exp": now + ACCESS_TOKEN_LIFETIME,
    }
    if token.opening_id is not None:
        claims["opening"] = str(token.opening_id)
    return jwt.encode(
        claims,
        settings.auth_secret.get_secret_value(),
        algorithm=ACCESS_TOKEN_ALGORITHM,
    )


def read_access_token(encoded: str) -> AccessToken | None:
    """Read an access token, or give nothing when it is expired or not one of ours."""
    try:
        claims = jwt.decode(
            encoded,
            settings.auth_secret.get_secret_value(),
            algorithms=[ACCESS_TOKEN_ALGORITHM],
            options={"require": ["sub", "sid", "iat", "exp"]},
        )
        opening = claims.get("opening")
        return AccessToken(
            account_id=UUID(claims["sub"]),
            session_id=UUID(claims["sid"]),
            opening_id=UUID(opening) if opening else None,
        )
    except jwt.InvalidTokenError, ValueError:
        return None


def create_refresh_token() -> str:
    return secrets.token_urlsafe(32)


def hash_refresh_token(token: str) -> str:
    """Hash a refresh token. It is long and random, so it needs no slow hash and no key."""
    return hashlib.sha256(token.encode()).hexdigest()


def create_pin_key(opening_id: UUID) -> str:
    """Make the key that keeps an account with a PIN open.

    It is always the same for one opening, so every tab that opens the account gets it. Only the
    id is stored, and it is in the access tokens: without AUTH_SECRET it does not give the key.
    """
    return keyed_hash("pin-key", str(opening_id))
