"""Simple protection against spam and oversized uploads."""

import time
from collections import defaultdict, deque
from collections.abc import Callable
from threading import Lock

from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse

from app.services.photos import MAX_PHOTO_BYTES

# The photo plus a little room for the other form fields.
MAX_BODY_BYTES = MAX_PHOTO_BYTES + 100_000


class RateLimiter:
    """Counts recent requests per visitor, in this server's memory only.

    Addresses are never written to disk and are dropped once the window passes.
    This is enough for one server; several servers would need a shared counter.
    """

    def __init__(self, limit: int, seconds: float, now: Callable[[], float] = time.monotonic) -> None:
        self.limit = limit
        self.seconds = seconds
        self._now = now
        self._visits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, visitor: str) -> None:
        oldest_allowed = self._now() - self.seconds
        with self._lock:
            for key in [k for k, times in self._visits.items() if times[-1] <= oldest_allowed]:
                del self._visits[key]
            times = self._visits[visitor]
            while times and times[0] <= oldest_allowed:
                times.popleft()
            if len(times) >= self.limit:
                raise HTTPException(
                    429, "too_many_requests", headers={"Retry-After": str(int(times[0] - oldest_allowed) + 1)}
                )
            times.append(self._now())


def visitor_address(request: Request) -> str:
    header = request.app.state.settings.client_ip_header
    if header and (address := request.headers.get(header)):
        return address
    return request.client.host if request.client else "unknown"


async def limit_body_size(request: Request, call_next):
    """Refuse a large upload before reading it."""
    if request.method in ("POST", "PUT", "PATCH"):
        length = request.headers.get("content-length", "")
        if not length.isdigit():
            return JSONResponse({"detail": "length_required"}, status_code=411)
        if int(length) > MAX_BODY_BYTES:
            return JSONResponse({"detail": "photo_too_large"}, status_code=413)
    return await call_next(request)
