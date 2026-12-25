"""Where a request comes from."""

from functools import lru_cache
from ipaddress import IPv6Address, ip_address, ip_network
from typing import Annotated

from fastapi import Depends, Request

from src.core.logging import get_logger

logger = get_logger(__name__)

# One home or one server usually gets all the addresses of a /64, so they count as one.
IPV6_PREFIX = 64


def network_of(host: str | None) -> str:
    """Name the network an address belongs to: the address itself, or its /64 in IPv6."""
    try:
        address = ip_address(host or "")
    except ValueError:
        return "unknown"
    if isinstance(address, IPv6Address):
        if address.ipv4_mapped is not None:
            return str(address.ipv4_mapped)
        return str(ip_network((int(address), IPV6_PREFIX), strict=False))
    return str(address)


def get_network(request: Request) -> str:
    """Name the network of a request.

    Behind a proxy, the server puts the client's address in `request.client`, but only when
    FORWARDED_ALLOW_IPS says that proxy can be trusted. Never read the headers here: anybody
    can send them.
    """
    host = request.client.host if request.client else None
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded and host and host not in forwarded:
        _warn_about_proxy()
    return network_of(host)


NetworkDep = Annotated[str, Depends(get_network)]


@lru_cache
def _warn_about_proxy() -> None:
    """Warn once, not on every request."""
    logger.warning(
        "Requests come through a proxy that FORWARDED_ALLOW_IPS does not name, so everybody "
        "behind it shares the same limits. See api/docs/architecture.md."
    )
