from fastapi import APIRouter

from src.core.errors.contract import errors
from src.modules.accounts.resources import AccountResource
from src.modules.auth.sessions.dependencies import ACCOUNT_IN_USE, CurrentAccountDep

router = APIRouter(prefix="/account", tags=["Account"])


@router.get("", summary="Get the account in use", responses=errors(*ACCOUNT_IN_USE))
async def get_current_account(account: CurrentAccountDep) -> AccountResource:
    """Get the account in use."""
    return AccountResource.of(account)
