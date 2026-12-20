"""MoshaMukto photo screening. Run locally with: uvicorn app.main:app --port 8001

The service looks for objects that can hold water. It cannot see larvae or
confirm that mosquitoes are breeding, so it only ever flags a POTENTIAL
breeding site for a person to review.
"""

import logging
import secrets
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from threading import Lock
from typing import Annotated

from fastapi import Depends, FastAPI, File, Header, HTTPException, Request, UploadFile
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.config import Settings, get_settings
from app.detector import Detector
from app.images import PhotoError, open_photo

logger = logging.getLogger("uvicorn.error")

MESSAGES = {
    True: "Potential breeding site. A person must review it.",
    False: "Nothing was flagged. This does not mean that the place is safe.",
}
UNSURE_MESSAGE = "The AI is not sure. A person must look at the photo."


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, protected_namespaces=())


class Box(ApiModel):
    left: float
    top: float
    right: float
    bottom: float


class DetectedObject(ApiModel):
    class_id: int
    class_name: str = Field(alias="class")
    confidence: float
    box: Box = Field(description="Pixels in the upright photo, whose size is imageWidth x imageHeight")


class Prediction(ApiModel):
    qualifies: bool = Field(description="True when any detection reaches the threshold")
    unsure: bool = Field(description="True when there are only weaker detections, so a person should look")
    message: str
    threshold: float
    model_version: str
    image_width: int
    image_height: int
    detections: list[DetectedObject]


class Health(ApiModel):
    status: str
    model_version: str
    threshold: float


def check_key(request: Request, x_api_key: Annotated[str | None, Header()] = None) -> None:
    expected = request.app.state.settings.api_key
    if expected and expected.get_secret_value():
        # compare_digest takes the same time however much of the key is right.
        if not secrets.compare_digest((x_api_key or "").encode(), expected.get_secret_value().encode()):
            raise HTTPException(401, "api_key_invalid")


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        # Loaded once here. If the file is missing or damaged the service refuses to start.
        app.state.detector = Detector(settings.model_path, settings.ignored_objects)
        if not (settings.api_key and settings.api_key.get_secret_value()):
            logger.warning("API_KEY is not set, so anyone who can reach this service can use it")
        yield

    app = FastAPI(title="MoshaMukto photo screening", version="1.0.0", lifespan=lifespan)
    app.state.settings = settings
    # Unpacked photos are large, so a small server handles one at a time.
    one_at_a_time = Lock()

    @app.middleware("http")
    async def limit_body_size(request: Request, call_next):
        """Refuse a large upload before reading it."""
        if request.method == "POST":
            length = request.headers.get("content-length", "")
            if not length.isdigit():
                return JSONResponse({"detail": "length_required"}, status_code=411)
            if int(length) > settings.max_photo_bytes + 10_000:  # room for the form around the photo
                return JSONResponse({"detail": "photo_too_large"}, status_code=413)
        return await call_next(request)

    @app.get("/health")
    def health() -> Health:
        return Health(
            status="ok", model_version=app.state.detector.version, threshold=settings.confidence_threshold
        )

    @app.post("/predict", dependencies=[Depends(check_key)])
    def predict(image: Annotated[UploadFile, File(description="JPEG, PNG or WebP")]) -> Prediction:
        data = image.file.read(settings.max_photo_bytes + 1)
        if len(data) > settings.max_photo_bytes:
            raise HTTPException(413, "photo_too_large")
        detector: Detector = app.state.detector
        try:
            with one_at_a_time:
                photo = open_photo(data)
                found = detector.detect(photo, min(settings.minimum_confidence, settings.confidence_threshold))
        except PhotoError as error:
            raise HTTPException(413 if str(error) == "photo_too_large" else 422, str(error)) from error
        qualifies = any(item.confidence >= settings.confidence_threshold for item in found)
        unsure = bool(found) and not qualifies
        return Prediction(
            qualifies=qualifies,
            unsure=unsure,
            message=UNSURE_MESSAGE if unsure else MESSAGES[qualifies],
            threshold=settings.confidence_threshold,
            model_version=detector.version,
            image_width=photo.width,
            image_height=photo.height,
            detections=[
                DetectedObject(
                    class_id=item.class_id,
                    class_name=item.class_name,
                    confidence=item.confidence,
                    box=Box(**dict(zip(("left", "top", "right", "bottom"), item.box, strict=True))),
                )
                for item in found
            ],
        )

    return app


app = create_app()
