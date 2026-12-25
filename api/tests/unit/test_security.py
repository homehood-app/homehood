import asyncio
from uuid import uuid7

from src.core.security.codes import create_code, hash_code, hash_pin
from src.core.security.passwords import hash_password, verify_password
from src.core.security.tokens import create_refresh_token


async def test_a_password_matches_only_its_own_hash() -> None:
    password_hash = await hash_password("correct horse")

    assert password_hash.startswith("$argon2id$")
    assert await verify_password("correct horse", password_hash)
    assert not await verify_password("Correct horse", password_hash)
    assert not await verify_password("correct horse", None)
    # Each hash has its own salt.
    assert await hash_password("correct horse") != password_hash


async def test_an_accent_is_the_same_however_the_keyboard_composes_it() -> None:
    assert await verify_password("cafe\u0301 bom", await hash_password("caf\u00e9 bom"))


async def test_hashing_does_not_block_the_event_loop() -> None:
    hashing = asyncio.create_task(hash_password("correct horse"))
    turns = 0
    while not hashing.done():
        await asyncio.sleep(0.001)
        turns += 1

    assert turns > 1


def test_codes_have_6_digits() -> None:
    codes = {create_code() for _ in range(200)}

    assert len(codes) > 150
    assert all(len(code) == 6 and code.isdecimal() for code in codes)


def test_the_hash_of_a_code_belongs_to_its_owner() -> None:
    owner = uuid7()

    assert hash_code("123456", owner_id=owner) == hash_code("123456", owner_id=owner)
    assert hash_code("123456", owner_id=owner) != hash_code("123456", owner_id=uuid7())


def test_the_hash_of_a_pin_belongs_to_its_owner() -> None:
    owner = uuid7()

    assert hash_pin("1234", owner_id=owner) == hash_pin("1234", owner_id=owner)
    assert hash_pin("1234", owner_id=owner) != hash_pin("1234", owner_id=uuid7())
    assert hash_pin("1234", owner_id=owner) != hash_code("1234", owner_id=owner)


def test_refresh_tokens_are_long_and_never_repeat() -> None:
    assert len(create_refresh_token()) == 43
    assert create_refresh_token() != create_refresh_token()
