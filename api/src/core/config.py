from email.policy import default as email_policy
from functools import lru_cache
from typing import Literal, Self

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL

Environment = Literal["local", "test", "staging", "production"]
EmailProviderName = Literal["smtp"]
SmtpSecurity = Literal["starttls", "tls", "none"]

# As long as the hash it is used with, which is what RFC 7518 asks for HS256.
AUTH_SECRET_MIN_LENGTH = 32


class Settings(BaseSettings):
    """Configuration read from environment variables, or from a .env file in api/."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        # The input holds the passwords, and these errors end up in the logs.
        hide_input_in_errors=True,
    )

    app_name: str = "Homehood API"
    environment: Environment = "local"
    debug: bool = False
    log_level: str = "INFO"

    # The defaults match the development database in the root .env.development.
    postgres_host: str = "localhost"
    postgres_port: int = 5432
    postgres_user: str = "homehood"
    postgres_password: SecretStr = SecretStr("homehood")
    postgres_db: str = "homehood"
    database_echo: bool = False
    database_pool_size: int = 5
    database_max_overflow: int = 10

    # Signs the access tokens and protects the confirmation codes. It has no default, so no
    # installation runs with a secret that anybody can read here.
    auth_secret: SecretStr = SecretStr("")
    # Browsers send a secure cookie only over HTTPS. Turn it off to use http on a home network.
    session_cookie_secure: bool = True

    # The service that delivers email. Without one, the installation sends no email.
    email_provider: EmailProviderName | None = None
    # An address, or a name and an address: `Homehood <homehood@example.com>`.
    email_from: str | None = None
    # Whether a person confirms their email address to sign up. Unset, the installation asks
    # for it when it sends email.
    email_confirmation: bool | None = None

    # Only for the "smtp" provider. "starttls" starts in the clear and must switch to TLS,
    # usually on port 587; "tls" is encrypted from the start, usually on port 465; "none" is
    # never encrypted.
    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_username: str | None = None
    smtp_password: SecretStr | None = None
    smtp_security: SmtpSecurity = "starttls"
    smtp_timeout_seconds: float = Field(default=10, gt=0)

    @field_validator(
        "email_provider",
        "email_from",
        "email_confirmation",
        "smtp_host",
        "smtp_username",
        "smtp_password",
        mode="before",
    )
    @classmethod
    def _treat_empty_as_unset(cls, value: object) -> object:
        return None if isinstance(value, str) and not value.strip() else value

    @field_validator("email_from")
    @classmethod
    def _check_email_from(cls, value: str | None) -> str | None:
        if value is None:
            return None
        header = email_policy.header_factory("From", value)
        if header.defects or len(header.addresses) != 1 or not header.addresses[0].domain:
            raise ValueError(
                "EMAIL_FROM must be one address, such as homehood@example.com "
                "or Homehood <homehood@example.com>"
            )
        return value

    @model_validator(mode="after")
    def _check_auth_secret(self) -> Self:
        if len(self.auth_secret.get_secret_value()) < AUTH_SECRET_MIN_LENGTH:
            raise ValueError(
                f"AUTH_SECRET is required, with at least {AUTH_SECRET_MIN_LENGTH} characters. "
                "Generate one with: openssl rand -base64 48"
            )
        return self

    @model_validator(mode="after")
    def _check_email_settings(self) -> Self:
        if self.email_provider and not self.email_from:
            raise ValueError("EMAIL_FROM is required when EMAIL_PROVIDER is set")
        if self.email_provider == "smtp" and not self.smtp_host:
            raise ValueError("SMTP_HOST is required when EMAIL_PROVIDER is smtp")
        if (self.smtp_username is None) != (self.smtp_password is None):
            raise ValueError("SMTP_USERNAME and SMTP_PASSWORD must be set together")
        if self.email_confirmation and not self.email_provider:
            raise ValueError("EMAIL_PROVIDER is required when EMAIL_CONFIRMATION is on")
        return self

    @property
    def sends_email(self) -> bool:
        """Whether this installation sends email."""
        return self.email_provider is not None

    @property
    def confirms_email(self) -> bool:
        """Whether this installation asks people to confirm their email address."""
        return self.sends_email if self.email_confirmation is None else self.email_confirmation

    @property
    def database_url(self) -> URL:
        return URL.create(
            drivername="postgresql+asyncpg",
            username=self.postgres_user,
            password=self.postgres_password.get_secret_value(),
            host=self.postgres_host,
            port=self.postgres_port,
            database=self.postgres_db,
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
