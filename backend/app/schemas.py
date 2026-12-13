"""The shape of API requests and responses, in camelCase like the frontend."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

SiteType = Literal["container", "tyre", "construction", "drain", "rooftop", "other"]


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class ReportCreated(ApiModel):
    reference: str
    tracking_code: str = Field(description="Shown only once. It cannot be recovered later.")
    status: str
    created_at: datetime


class TrackRequest(ApiModel):
    tracking_code: str = Field(min_length=1, max_length=40)


class StatusChange(ApiModel):
    status: str
    changed_at: datetime


class TrackedReport(ApiModel):
    reference: str
    site_type: str
    area: str | None
    status: str
    created_at: datetime
    history: list[StatusChange]


class MapReport(ApiModel):
    lat: float = Field(description="Rounded to about 100 m")
    lng: float = Field(description="Rounded to about 100 m")
    site_type: str
    area: str | None
    status: str
    is_sample: bool
