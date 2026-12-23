from typing import Literal

from pydantic import BaseModel


class HealthResource(BaseModel):
    status: Literal["ok"] = "ok"
