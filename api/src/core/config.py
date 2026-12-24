from functools import lru_cache
from typing import Literal

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL

Environment = Literal["local", "test", "staging", "production"]


class Settings(BaseSettings):
    """Configuration read from environment variables, or from a .env file in api/."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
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
