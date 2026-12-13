"""Settings, read from environment variables or backend/.env."""

from functools import lru_cache
from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    # SecretStr keeps passwords and keys out of logs and error messages.
    database_url: SecretStr | None = None
    supabase_url: str | None = None
    supabase_secret_key: SecretStr | None = None
    photo_bucket: str = "report-photos"
    # Comma-separated list of sites allowed to call the API from a browser.
    allowed_origins: str = "http://localhost:5173,http://localhost:4173"
    # Behind a hosting proxy every visitor seems to share one address. This names
    # the header in which the proxy puts the real one. Leave empty without a proxy,
    # because visitors could then fake the header.
    client_ip_header: str | None = None

    @property
    def origins(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
