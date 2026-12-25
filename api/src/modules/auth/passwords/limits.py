"""How often somebody can try to sign in. The reasons are in decision 0006."""

from datetime import timedelta

from src.modules.rate_limits.service import Limit

# Only failures count. The first limit is the one a person can reach, and the second stops guesses
# that come from many networks. It is far looser, so that keeping somebody out of their account
# takes many networks too.
SIGN_IN_TO_ADDRESS_FROM_NETWORK = Limit("sign-in", uses=10, every=timedelta(minutes=5))
SIGN_IN_TO_ADDRESS = Limit("sign-in-address", uses=100, every=timedelta(minutes=1))
SIGN_IN_FROM_NETWORK = Limit("sign-in-network", uses=50, every=timedelta(minutes=1))
