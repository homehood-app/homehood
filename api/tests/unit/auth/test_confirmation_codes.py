from uuid import uuid7

from src.modules.auth.confirmation_codes.codes import create_code, hash_code


def test_codes_have_6_digits() -> None:
    codes = {create_code() for _ in range(200)}

    assert len(codes) > 150
    assert all(len(code) == 6 and code.isdecimal() for code in codes)


def test_the_hash_of_a_code_belongs_to_its_owner() -> None:
    owner = uuid7()

    assert hash_code("123456", owner_id=owner) == hash_code("123456", owner_id=owner)
    assert hash_code("123456", owner_id=owner) != hash_code("123456", owner_id=uuid7())
