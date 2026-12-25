from src.core.errors.contract import errors
from src.core.errors.exceptions import InvalidRequestError
from src.main import create_app
from src.modules.auth.pins.exceptions import NoPinError, PinAlreadyOnError
from src.modules.rate_limits.exceptions import TooManyAttemptsError


def test_every_route_has_a_summary_and_one_group_that_is_described() -> None:
    contract = create_app().openapi()
    groups = {tag["name"] for tag in contract["tags"] if tag["description"]}

    used = set()
    for path, operations in contract["paths"].items():
        for method, operation in operations.items():
            assert len(operation["tags"]) == 1, f"{method} {path}"
            used.update(operation["tags"])
            # FastAPI makes one up from the name of the function when there is none.
            made_up = operation["operationId"].replace("_", " ").title()
            assert operation["summary"] != made_up, f"{method} {path}"
    assert used == groups


def test_the_errors_of_a_route_come_from_its_exceptions() -> None:
    declared = errors(InvalidRequestError, NoPinError, PinAlreadyOnError, TooManyAttemptsError)

    assert list(declared) == [409, 422, 429]
    assert declared[422]["description"] == "`invalid_request`: Some fields are not valid."
    # Several with the same status, each with its own code.
    assert declared[409]["description"] == (
        "- `no_pin`: This account has no PIN on this device.\n"
        "- `pin_already_on`: This account already has a PIN on this device."
    )
    assert "headers" not in declared[409]
    assert list(declared[429]["headers"]) == ["Retry-After"]
