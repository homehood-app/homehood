from src.main import create_app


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
