import hashlib
import hmac
import json

from src.core.config import settings


def keyed_hash(purpose: str, *parts: str) -> str:
    """Hash something short or easy to guess, such as a code or an email address.

    The key keeps whoever reads the database from trying every possibility.
    """
    key = settings.auth_secret.get_secret_value().encode()
    text = json.dumps([purpose, *parts])
    return hmac.new(key, text.encode(), hashlib.sha256).hexdigest()


def same_hash(one: str, other: str) -> bool:
    return hmac.compare_digest(one, other)
