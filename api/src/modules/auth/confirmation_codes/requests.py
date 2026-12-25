from typing import Annotated

from pydantic import BaseModel, StringConstraints

Code = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^[0-9]{6}$")]


class CodeRequest(BaseModel):
    code: Code
