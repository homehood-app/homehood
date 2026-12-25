"""The cookies that keep a browser signed in: one per session, so one per account."""

from collections.abc import Generator, Mapping
from contextlib import contextmanager
from datetime import timedelta
from uuid import UUID

from fastapi import Response

from src.modules.auth.sessions.exceptions import SessionEndedError
from src.modules.auth.sessions.service import OpenedSession

# The longest browsers accept. Every refresh starts it again.
LIFETIME = timedelta(days=400)


class SessionCookies:
    """Reads and writes the session cookies.

    The name holds the session's id and the value its refresh token, so the accounts signed in
    on a browser never overwrite each other. Scripts cannot read them, and browsers send them
    only to requests that come from this same site.
    """

    def __init__(self, *, secure: bool) -> None:
        self.secure = secure
        # Browsers accept a __Host- cookie only from this exact host and over HTTPS, so no other
        # subdomain can plant one.
        self.prefix = "__Host-homehood-session-" if secure else "homehood-session-"

    def read(self, cookies: Mapping[str, str]) -> dict[UUID, str]:
        """Give the refresh token of each session in a request's cookies."""
        tokens: dict[UUID, str] = {}
        for name, value in cookies.items():
            if name.startswith(self.prefix):
                try:
                    tokens[UUID(name.removeprefix(self.prefix))] = value
                except ValueError:
                    continue
        return tokens

    def keep(self, response: Response, opened: OpenedSession) -> None:
        """Leave the device with what it needs once a session is started, refreshed or opened."""
        for session_id in opened.replaced:
            self.delete(response, session_id)
        if opened.refresh_token is not None:
            self.set(response, opened.session.id, opened.refresh_token)

    def set(self, response: Response, session_id: UUID, refresh_token: str) -> None:
        self._write(response, session_id, refresh_token, LIFETIME)

    def delete(self, response: Response, session_id: UUID) -> None:
        self._write(response, session_id, "", timedelta(0))

    @contextmanager
    def delete_if_ended(self, session_id: UUID) -> Generator[None]:
        """Delete the cookie of a session that turns out to have ended: it is good for nothing."""
        try:
            yield
        except SessionEndedError as error:
            response = Response()
            self.delete(response, session_id)
            error.headers["set-cookie"] = response.headers["set-cookie"]
            raise

    def _write(self, response: Response, session_id: UUID, value: str, lifetime: timedelta) -> None:
        response.set_cookie(
            f"{self.prefix}{session_id}",
            value,
            max_age=int(lifetime.total_seconds()),
            path="/",
            secure=self.secure,
            httponly=True,
            samesite="strict",
        )
