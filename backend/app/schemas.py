"""The shape of API requests and responses, in camelCase like the frontend."""

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

SiteType = Literal["container", "tyre", "construction", "drain", "rooftop", "other"]


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, protected_namespaces=())


class ReportCreated(ApiModel):
    reference: str
    tracking_code: str = Field(description="Shown only once. It cannot be recovered later.")
    status: str
    created_at: datetime


class PhotoCheck(ApiModel):
    result: Literal["accepted", "rejected", "not_screened"]


class TrackRequest(ApiModel):
    tracking_code: str = Field(min_length=1, max_length=40)


class StatusChange(ApiModel):
    status: str
    changed_at: datetime


class CleanUp(ApiModel):
    """The latest finished clean-up, as the resident sees it."""

    completed_at: datetime
    has_photo: bool
    answer: Literal["clean", "not_clean"] | None = Field(description="What the resident said, once")


class AnswerRequest(TrackRequest):
    answer: Literal["clean", "not_clean"]


class TrackedReport(ApiModel):
    reference: str
    site_type: str
    area: str | None
    status: str
    created_at: datetime
    history: list[StatusChange]
    clean_up: CleanUp | None


class MapReport(ApiModel):
    lat: float = Field(description="Rounded to about 100 m")
    lng: float = Field(description="Rounded to about 100 m")
    site_type: str
    area: str | None
    status: str
    is_sample: bool
    # The day only: an exact time could help someone guess who sent a report.
    reported_on: date = Field(description="Day in Bangladesh")
    cleaned_on: date | None = Field(description="Day of the latest clean-up, if the report is resolved")


class StaffMember(ApiModel):
    id: UUID
    display_name: str
    role: str


class StaffStatusChange(StatusChange):
    changed_by: str | None = Field(description="Empty when the resident sent the report")
    note: str


class StaffAction(ApiModel):
    id: UUID
    action_type: str
    assigned_to: str
    status: str
    created_at: datetime
    completed_at: datetime | None
    has_photo: bool = Field(description="True when there is a photo taken after the work")
    resident_answer: Literal["clean", "not_clean"] | None


class DetectedObject(ApiModel):
    object: str = Field(description="What the model recognised, for example Tire")
    confidence: float
    box: list[float] = Field(description="Left, top, right, bottom as fractions of the photo")


class Screening(ApiModel):
    """A machine suggestion. It never changes a report's status."""

    flagged: bool = Field(description="True for a POTENTIAL breeding site, to be reviewed by a person")
    threshold: float | None
    model_version: str
    detections: list[DetectedObject]


class StaffReport(ApiModel):
    id: UUID
    reference: str
    lat: float
    lng: float
    site_type: str
    area: str | None
    description: str
    status: str
    has_photo: bool
    is_sample: bool
    created_at: datetime
    screening: Screening | None = Field(description="Empty when the photo was not screened")
    actions: list[StaffAction]
    history: list[StaffStatusChange]


class ReviewRequest(ApiModel):
    status: Literal["under_review", "verified", "rejected", "needs_follow_up"]
    note: str = Field(default="", max_length=500)


class AssignRequest(ApiModel):
    action_type: Literal["clean_up", "larvicide", "follow_up", "other"]
    assigned_to: UUID


class ActionUpdate(ApiModel):
    # Finishing needs a photo, so it has an address of its own.
    status: Literal["in_progress"]
