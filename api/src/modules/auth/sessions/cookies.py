"""The cookies that keep a browser signed in: one per session, so one per account."""

from datetime import timedelta

from fastapi import Response

from src.modules.auth.sessions.service import OpenedSession

# The longest browsers accept.
LIFETIME = timedelta(days=400)


class SessionCookies:
    """Writes the session cookies.

    The name holds the session's id and the value its refresh token, so the accounts signed in
    on a browser never overwrite each other. Scripts cannot read them, and browsers send them
    only to requests that come from this same site.
    """

    def __init__(self, *, secure: bool) -> None:
        self.secure = secure
        # Browsers accept a __Host- cookie only from this exact host and over HTTPS, so no other
        # subdomain can plant one.
        self.prefix = "__Host-homehood-session-" if secure else "homehood-session-"

    def keep(self, response: Response, opened: OpenedSession) -> None:
        """Leave the device with what it needs once a session is opened."""
        response.set_cookie(
            f"{self.prefix}{opened.session.id}",
            opened.refresh_token,
            max_age=int(LIFETIME.total_seconds()),
            path="/",
            secure=self.secure,
            httponly=True,
            samesite="strict",
        )
