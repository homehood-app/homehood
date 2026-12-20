import os

# Must run before any `src` import: settings are read once, at import time.
os.environ["ENVIRONMENT"] = "test"

import pytest
from fastapi.testclient import TestClient

from src.main import create_app


@pytest.fixture
def client() -> TestClient:
    return TestClient(create_app())
