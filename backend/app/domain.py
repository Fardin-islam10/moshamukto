"""Allowed values and the report lifecycle (docs/architecture.md section 7)."""

SITE_TYPES = ("container", "tyre", "construction", "drain", "rooftop", "other")
AI_LABELS = (*SITE_TYPES, "not_a_breeding_site", "unclear_image")

REPORT_STATUSES = (
    "submitted",
    "under_review",
    "verified",
    "rejected",
    "needs_follow_up",
    "action_assigned",
    "resolved",
)

ACTION_TYPES = ("clean_up", "larvicide", "follow_up", "other")
ACTION_STATUSES = ("assigned", "in_progress", "done")

STAFF_ROLES = ("reviewer", "officer", "admin")

# Every status a report may move to next. Anything else is refused.
STATUS_TRANSITIONS: dict[str, tuple[str, ...]] = {
    "submitted": ("under_review",),
    "under_review": ("verified", "rejected", "needs_follow_up"),
    "needs_follow_up": ("verified", "rejected"),
    "verified": ("action_assigned",),
    "action_assigned": ("resolved",),
    "rejected": (),
    "resolved": (),
}


# A reviewer has confirmed these, so they may appear on the public map.
PUBLIC_STATUSES = ("verified", "action_assigned", "resolved")


# A resident may offer an own clean-up until an officer has been given the job.
RESIDENT_CLEAN_UP_STATUSES = ("submitted", "under_review", "needs_follow_up", "verified")


def can_transition(current: str, following: str) -> bool:
    return following in STATUS_TRANSITIONS.get(current, ())
