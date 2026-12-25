from typing import Annotated

from fastapi import Depends

from src.core.database.session import SessionDep
from src.modules.accounts.service import AccountsService


def get_accounts_service(session: SessionDep) -> AccountsService:
    return AccountsService(session)


AccountsServiceDep = Annotated[AccountsService, Depends(get_accounts_service)]
