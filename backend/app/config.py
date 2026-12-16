"""Settings, read from environment variables or backend/.env."""

from functools import lru_cache
from pathlib import Path

from psycopg import ProgrammingError
from psycopg.conninfo import conninfo_to_dict
from pydantic import SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore", hide_input_in_errors=True)

    # SecretStr keeps passwords and keys out of logs and error messages.
    database_url: SecretStr | None = None
    supabase_url: str | None = None
    supabase_secret_key: SecretStr | None = None
    photo_bucket: str = "report-photos"
    # Address and shared key of the photo screening service (ai-service/).
    # Without an address, reports are saved as "not screened".
    ai_service_url: str | None = None
    ai_service_key: SecretStr | None = None
    # Comma-separated list of sites allowed to call the API from a browser.
    allowed_origins: str = "http://localhost:5173,http://localhost:4173"
    # Behind a hosting proxy every visitor seems to share one address. This names
    # the header in which the proxy puts the real one. Leave empty without a proxy,
    # because visitors could then fake the header.
    client_ip_header: str | None = None

    @field_validator("database_url")
    @classmethod
    def check_database_url(cls, value: SecretStr | None) -> SecretStr | None:
        """Catch a badly copied address here, because the database driver's own
        error would print the whole address, password included."""
        if value is None:
            return None
        url = value.get_secret_value().strip()
        try:
            valid = (
                url.startswith(("postgresql://", "postgres://"))
                and len(url.split()) == 1  # no spaces or line breaks inside
                and bool(conninfo_to_dict(url).get("host"))
            )
        except ProgrammingError:
            valid = False
        if not valid:
            raise ValueError("DATABASE_URL must look like postgresql://USER:PASSWORD@HOST:5432/postgres")
        return SecretStr(url)

    @property
    def origins(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
