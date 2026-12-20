"""Settings, read from environment variables or ai-service/.env."""

from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

SERVICE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=SERVICE_DIR / ".env", extra="ignore", hide_input_in_errors=True, protected_namespaces=()
    )

    model_path: Path = SERVICE_DIR / "models" / "moshamukto_v2.onnx"
    # A photo is flagged when any detection reaches this confidence.
    confidence_threshold: float = Field(default=0.50, ge=0, le=1)
    # Between this and the threshold the AI is not sure, and a person decides.
    # Weaker detections are left out of the answer completely.
    minimum_confidence: float = Field(default=0.25, ge=0, le=1)
    # Objects the model was taught but does not know well enough. They never count.
    ignored_objects: frozenset[str] = frozenset({"Water-Container"})
    max_photo_bytes: int = Field(default=10 * 1024 * 1024, gt=0)
    # Callers must send this in the X-API-Key header. Empty means no check.
    api_key: SecretStr | None = None


@lru_cache
def get_settings() -> Settings:
    return Settings()
