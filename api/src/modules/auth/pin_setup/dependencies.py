from typing import Annotated

from fastapi import Depends

from src.core.database.session import SessionDep
from src.modules.auth.pin_setup.service import PinSetupService
from src.modules.auth.pins.dependencies import PinsServiceDep
from src.modules.auth.sessions.dependencies import SessionsServiceDep


def get_pin_setup_service(
    session: SessionDep, pins: PinsServiceDep, sessions: SessionsServiceDep
) -> PinSetupService:
    return PinSetupService(session, pins=pins, sessions=sessions)


PinSetupServiceDep = Annotated[PinSetupService, Depends(get_pin_setup_service)]
