"""What is derived from AUTH_SECRET for PINs."""

from uuid import UUID

from src.core.security.hashes import keyed_hash


def hash_pin(pin: str, *, owner_id: UUID) -> str:
    return keyed_hash("pin", str(owner_id), pin)


def create_pin_key(opening_id: UUID) -> str:
    """Make the key that keeps an account with a PIN open.

    It is always the same for one opening, so every tab that opens the account gets it. Only the
    id is stored, and it is in the access tokens: without AUTH_SECRET it does not give the key.
    """
    return keyed_hash("pin-key", str(opening_id))
