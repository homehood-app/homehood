"""Hashes of passwords, which are slow on purpose."""

import asyncio
import secrets
import unicodedata
from concurrent.futures import ThreadPoolExecutor

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

# Argon2id, with the parameters RFC 9106 recommends when memory is limited.
_hasher = PasswordHasher()
# Each hash uses 64 MiB, so only a few run at once. The others wait for their turn.
_hashing_threads = ThreadPoolExecutor(max_workers=4, thread_name_prefix="passwords")
# What a password is compared with when there is no account, so both cases take as long.
_NO_PASSWORD_HASH = _hasher.hash(secrets.token_urlsafe())


def _normalize(password: str) -> str:
    """Give the same text for a password typed on keyboards that compose accents differently."""
    return unicodedata.normalize("NFKC", password)


async def hash_password(password: str) -> str:
    loop = asyncio.get_running_loop()
    return await loop.run_in_executor(_hashing_threads, _hasher.hash, _normalize(password))


async def verify_password(password: str, password_hash: str | None) -> bool:
    """Check a password. Without a hash the answer is no, and takes as long to come."""

    def verify() -> bool:
        try:
            return _hasher.verify(password_hash or _NO_PASSWORD_HASH, _normalize(password))
        except VerifyMismatchError:
            return False

    matches = await asyncio.get_running_loop().run_in_executor(_hashing_threads, verify)
    return matches and password_hash is not None
