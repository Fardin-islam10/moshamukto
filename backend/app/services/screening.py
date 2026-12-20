"""Ask the separate AI service (ai-service/) whether a photo shows a potential
breeding site.

A photo in which the AI recognises nothing is refused before anything is saved.
If it is not sure, the report is saved for a person to decide.
If the AI service is missing, asleep, slow or broken, the report is saved anyway
and stays "not screened", so people still see it.
"""

import logging
import time
from threading import Lock
from typing import Annotated
from uuid import UUID

import httpx
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool
from pydantic import BaseModel, Field, ValidationError

from app.config import Settings
from app.db import transaction

logger = logging.getLogger(__name__)

# The free AI server needs up to a minute to wake up, and may refuse calls meanwhile.
TIMEOUT_SECONDS = 75
RETRY_PAUSES = (5, 15, 30)
WAKE_INTERVAL_SECONDS = 60

# How long a resident may wait for an answer: while filling in the form, and when sending it.
CHECK_SECONDS = 60
SEND_SECONDS = 20

# The object the model recognises, as the closest site type in a report.
SITE_TYPES = {"Tire": "tyre", "Drain-Inlet": "drain", "Bottle": "container", "Vase": "container", "Coconut-Exocarp": "container"}

Fraction = Annotated[float, Field(ge=0, le=1)]


class Box(BaseModel):
    left: float
    top: float
    right: float
    bottom: float


class Detection(BaseModel):
    object: str = Field(alias="class", max_length=50)
    confidence: Fraction
    box: Box


class Screening(BaseModel):
    """The answer of the AI service. Anything else is treated as a failure."""

    qualifies: bool
    unsure: bool = False  # saw something, but below the threshold: a person decides
    threshold: Fraction
    model_version: str = Field(alias="modelVersion", max_length=100)
    image_width: int = Field(alias="imageWidth", gt=0)
    image_height: int = Field(alias="imageHeight", gt=0)
    detections: list[Detection] = Field(max_length=100)


class ScreeningError(RuntimeError):
    """The AI service gave no usable answer."""


class PhotoScreener:
    def __init__(self, settings: Settings) -> None:
        self._client: httpx.Client | None = None
        self._pauses = RETRY_PAUSES
        self._last_wake = float("-inf")
        self._wake_lock = Lock()
        if settings.ai_service_url:
            key = settings.ai_service_key.get_secret_value() if settings.ai_service_key else ""
            self._client = httpx.Client(
                base_url=settings.ai_service_url.rstrip("/"),
                headers={"X-API-Key": key} if key else {},
                timeout=TIMEOUT_SECONDS,
            )

    def wake(self) -> None:
        """Give a sleeping AI server a head start. Never fails."""
        if self._client is None:
            return
        with self._wake_lock:  # one call a minute is enough, however many visitors there are
            if time.monotonic() - self._last_wake < WAKE_INTERVAL_SECONDS:
                return
            self._last_wake = time.monotonic()
        try:
            self._client.get("/health")
        except httpx.HTTPError as error:
            logger.warning("AI service did not wake up: %s", type(error).__name__)

    def try_screen(self, photo: bytes, seconds: float) -> Screening | None:
        """Screen while a resident waits. None means there was no answer in time."""
        try:
            return self.screen(photo, seconds)
        except ScreeningError as error:
            logger.warning("Photo not checked while the resident waited: %s", error)
            return None

    def screen(self, photo: bytes, seconds: float | None = None) -> Screening:
        """Ask the AI service, again if needed, but for no longer than `seconds`."""
        if self._client is None:
            raise ScreeningError("not configured")
        end = time.monotonic() + seconds if seconds else float("inf")
        for pause in (*self._pauses, None):
            try:
                response = self._client.post(
                    "/predict",
                    files={"image": ("photo.jpg", photo, "image/jpeg")},
                    timeout=max(1, min(TIMEOUT_SECONDS, end - time.monotonic())),
                )
                response.raise_for_status()
                return Screening.model_validate_json(response.content)
            except ValidationError as error:
                raise ScreeningError("unexpected answer") from error
            except httpx.HTTPStatusError as error:
                # 4xx means that asking again would get the same answer, except "too busy".
                status = error.response.status_code
                reason, final = f"status {status}", status < 500 and status != 429
            except httpx.HTTPError as error:
                reason, final = type(error).__name__, False
            if final or pause is None or time.monotonic() + pause >= end:
                raise ScreeningError(reason)
            time.sleep(pause)
        raise AssertionError("unreachable")

    def close(self) -> None:
        if self._client:
            self._client.close()


def save_result(pool: ConnectionPool | None, report_id: UUID, result: Screening) -> None:
    """Keep an answer with its saved report."""
    try:
        save_screening(pool, report_id, result)
    except Exception:  # nothing here may ever affect the saved report
        logger.exception("Report %s stays not screened", report_id)


def screen_report(screener: PhotoScreener, pool: ConnectionPool | None, report_id: UUID, photo: bytes) -> None:
    """Try again, patiently, after a report was saved without an AI answer."""
    try:
        result = screener.screen(photo)
    except ScreeningError as error:
        logger.warning("Report %s stays not screened: %s", report_id, error)
    except Exception:  # nothing here may ever affect the saved report
        logger.exception("Report %s stays not screened", report_id)
    else:
        save_result(pool, report_id, result)


def save_screening(pool: ConnectionPool | None, report_id: UUID, result: Screening) -> None:
    best = max(result.detections, key=lambda d: d.confidence, default=None)
    flagged = result.qualifies and best is not None
    detections = [
        {
            "object": d.object,
            "confidence": d.confidence,
            "box": [
                min(max(round(value, 4), 0), 1)
                for value in (
                    d.box.left / result.image_width,
                    d.box.top / result.image_height,
                    d.box.right / result.image_width,
                    d.box.bottom / result.image_height,
                )
            ],
        }
        for d in result.detections
    ]
    with transaction(pool) as db:
        db.execute(
            """
            insert into ai_assessments
                (report_id, model_version, predicted_label, confidence, abstained, detections, threshold)
            values (%s, %s, %s, %s, %s, %s, %s)
            """,
            (
                report_id,
                result.model_version,
                SITE_TYPES.get(best.object, "other") if flagged else None,
                best.confidence if flagged else None,
                not flagged,
                Jsonb(detections),
                result.threshold,
            ),
        )
