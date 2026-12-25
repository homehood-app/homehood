import pytest
from pydantic import ValidationError

from src.core.config import Settings, settings


def test_settings_read_environment_variables(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LOG_LEVEL", "DEBUG")

    assert Settings().log_level == "DEBUG"


def test_database_url_is_built_from_the_postgres_settings(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("POSTGRES_HOST", "db.example")
    monkeypatch.setenv("POSTGRES_PORT", "6543")
    monkeypatch.setenv("POSTGRES_USER", "ana")
    monkeypatch.setenv("POSTGRES_PASSWORD", "p@ss/word")
    monkeypatch.setenv("POSTGRES_DB", "home")

    url = Settings().database_url

    assert url.render_as_string(hide_password=False) == (
        "postgresql+asyncpg://ana:p%40ss%2Fword@db.example:6543/home"
    )


def test_settings_do_not_show_the_database_password(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("POSTGRES_PASSWORD", "p@ss/word")

    settings = Settings()

    assert "p@ss/word" not in repr(settings)
    assert "p%40ss%2Fword" not in str(settings.database_url)


def test_the_tests_run_without_email() -> None:
    assert not settings.sends_email


def test_an_installation_without_a_provider_sends_no_email(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SMTP_HOST", "mail.example.com")
    monkeypatch.delenv("EMAIL_PROVIDER")
    assert not Settings().sends_email

    monkeypatch.setenv("EMAIL_PROVIDER", "")
    assert not Settings().sends_email


@pytest.mark.parametrize("sender", ["homehood@example.com", "Família <homehood@example.com>"])
def test_an_installation_with_a_provider_sends_email(
    monkeypatch: pytest.MonkeyPatch, sender: str
) -> None:
    monkeypatch.setenv("EMAIL_PROVIDER", "smtp")
    monkeypatch.setenv("SMTP_HOST", "mail.example.com")
    monkeypatch.setenv("EMAIL_FROM", sender)

    settings = Settings()

    assert settings.sends_email
    assert settings.email_from == sender


def test_the_provider_must_be_a_known_one(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("EMAIL_PROVIDER", "pigeon")

    with pytest.raises(ValidationError, match="email_provider\n  Input should be 'smtp'"):
        Settings()


def test_a_provider_needs_a_sender(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("EMAIL_PROVIDER", "smtp")
    monkeypatch.setenv("SMTP_HOST", "mail.example.com")

    with pytest.raises(ValidationError, match="EMAIL_FROM is required when EMAIL_PROVIDER is set"):
        Settings()


def test_the_smtp_provider_needs_a_host(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("EMAIL_PROVIDER", "smtp")
    monkeypatch.setenv("EMAIL_FROM", "homehood@example.com")

    with pytest.raises(ValidationError, match="SMTP_HOST is required when EMAIL_PROVIDER is smtp"):
        Settings()


@pytest.mark.parametrize(
    "sender",
    ["Homehood", "homehood@", "Homehood <homehood>", "a@example.com, b@example.com"],
)
def test_the_sender_must_be_one_address(monkeypatch: pytest.MonkeyPatch, sender: str) -> None:
    monkeypatch.setenv("EMAIL_FROM", sender)

    with pytest.raises(ValidationError, match="EMAIL_FROM must be one address"):
        Settings()


@pytest.mark.parametrize("name", ["SMTP_USERNAME", "SMTP_PASSWORD"])
def test_the_smtp_username_and_password_go_together(
    monkeypatch: pytest.MonkeyPatch, name: str
) -> None:
    monkeypatch.setenv(name, "s3cret")

    with pytest.raises(ValidationError, match="must be set together") as raised:
        Settings()

    assert "s3cret" not in str(raised.value)


def test_settings_do_not_show_the_smtp_password(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SMTP_USERNAME", "homehood")
    monkeypatch.setenv("SMTP_PASSWORD", "s3cret")

    assert "s3cret" not in repr(Settings())


@pytest.mark.parametrize("secret", [None, "", "too-short-to-be-a-secret"])
def test_the_auth_secret_is_required_and_long(
    monkeypatch: pytest.MonkeyPatch, secret: str | None
) -> None:
    if secret is None:
        monkeypatch.delenv("AUTH_SECRET")
    else:
        monkeypatch.setenv("AUTH_SECRET", secret)

    with pytest.raises(ValidationError, match="AUTH_SECRET is required") as raised:
        Settings()

    assert "too-short" not in str(raised.value)


def test_settings_do_not_show_the_auth_secret() -> None:
    assert settings.auth_secret.get_secret_value() not in repr(settings)


@pytest.mark.parametrize(
    ("provider", "confirmation", "expected"),
    [("smtp", "", True), ("smtp", "true", True), ("smtp", "false", False), ("", "", False)],
)
def test_an_installation_that_sends_email_confirms_it_unless_told_not_to(
    monkeypatch: pytest.MonkeyPatch, provider: str, confirmation: str, expected: bool
) -> None:
    monkeypatch.setenv("EMAIL_PROVIDER", provider)
    monkeypatch.setenv("SMTP_HOST", "mail.example.com")
    monkeypatch.setenv("EMAIL_FROM", "homehood@example.com")
    monkeypatch.setenv("EMAIL_CONFIRMATION", confirmation)

    assert Settings().confirms_email is expected


def test_confirmation_needs_email(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("EMAIL_CONFIRMATION", "true")

    with pytest.raises(ValidationError, match="EMAIL_PROVIDER is required"):
        Settings()
