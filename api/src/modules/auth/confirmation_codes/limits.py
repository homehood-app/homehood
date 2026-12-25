"""How often somebody can ask for codes and try them. The reasons are in decision 0006."""

from datetime import timedelta

from src.modules.rate_limits.service import Limit

# Signing up counts as asking for a code, also where the installation sends none.
ASK_FOR_CODE_FROM_NETWORK = Limit("sign-up-network", uses=20, every=timedelta(minutes=5))
# An address gets few emails, whoever asks for them.
CODE_TO_ADDRESS = Limit("code-address", uses=5, every=timedelta(minutes=30))
# Only failures count. Each code has its own limit of tries as well.
TRY_CODE_FROM_NETWORK = Limit("try-code-network", uses=20, every=timedelta(minutes=5))
