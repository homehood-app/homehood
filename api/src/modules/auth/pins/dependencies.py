from typing import Annotated

from fastapi import Depends

from src.core.database.session import SessionDep
from src.modules.auth.passwords.dependencies import PasswordsServiceDep
from src.modules.auth.pins.service import PinsService


def get_pins_service(session: SessionDep, passwords: PasswordsServiceDep) -> PinsService:
    return PinsService(session, passwords=passwords)


PinsServiceDep = Annotated[PinsService, Depends(get_pins_service)]
