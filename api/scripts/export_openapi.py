"""Write the API's OpenAPI document to api/openapi.json.

The web app generates its API types from that file, and CI fails when it is out of date.
During `make up` the api-contract service runs this on every change to src/.
Run it by hand from api/ with: uv run python -m scripts.export_openapi
"""

import json
import os
from pathlib import Path

# The settings need a secret to load, and this script signs nothing with it.
os.environ.setdefault("AUTH_SECRET", "only-to-export-the-contract-not-a-secret")

from src.main import create_app

OUTPUT = Path(__file__).resolve().parent.parent / "openapi.json"


def main() -> None:
    schema = json.dumps(create_app().openapi(), indent=2) + "\n"
    # Leave the file alone when nothing changed, so watchers downstream stay quiet.
    if OUTPUT.exists() and OUTPUT.read_text() == schema:
        return
    OUTPUT.write_text(schema)
    print(f"Wrote {OUTPUT}")


if __name__ == "__main__":
    main()
