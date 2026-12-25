from src.modules.auth.sessions.tokens import create_refresh_token


def test_refresh_tokens_are_long_and_never_repeat() -> None:
    assert len(create_refresh_token()) == 43
    assert create_refresh_token() != create_refresh_token()
