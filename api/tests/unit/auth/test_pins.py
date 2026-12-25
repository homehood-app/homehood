from uuid import uuid7

from src.modules.auth.confirmation_codes.codes import hash_code
from src.modules.auth.pins.hashes import hash_pin


def test_the_hash_of_a_pin_belongs_to_its_owner() -> None:
    owner = uuid7()

    assert hash_pin("1234", owner_id=owner) == hash_pin("1234", owner_id=owner)
    assert hash_pin("1234", owner_id=owner) != hash_pin("1234", owner_id=uuid7())
    assert hash_pin("1234", owner_id=owner) != hash_code("1234", owner_id=owner)
