"""MoshaMukto API. Run locally with: uvicorn app.main:app --reload"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.auth import TokenVerifier
from app.config import Settings, get_settings
from app.db import create_pool
from app.limits import RateLimiter, limit_body_size
from app.routers import areas, health, reports, staff
from app.services.screening import PhotoScreener
from app.services.storage import PhotoStorage


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        if app.state.pool:
            # Connects in the background, so /health answers even if the database is down.
            app.state.pool.open()
        yield
        if app.state.pool:
            app.state.pool.close()
        app.state.storage.close()
        app.state.screener.close()

    app = FastAPI(title="MoshaMukto API", version="0.6.0", lifespan=lifespan)
    app.state.settings = settings
    app.state.pool = create_pool(settings)
    app.state.storage = PhotoStorage(settings)
    app.state.screener = PhotoScreener(settings)
    app.state.tokens = TokenVerifier(settings)
    # Generous enough for people sharing one network, such as a campus.
    app.state.report_limiter = RateLimiter(limit=20, seconds=3600)
    app.state.check_limiter = RateLimiter(limit=60, seconds=3600)
    app.state.track_limiter = RateLimiter(limit=30, seconds=60)

    app.middleware("http")(limit_body_size)
    # Added last so it runs first, and refused requests also get CORS headers.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.origins,
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
    )
    app.include_router(health.router)
    app.include_router(areas.router, prefix="/api/v1")
    app.include_router(reports.router, prefix="/api/v1")
    app.include_router(staff.router, prefix="/api/v1")
    return app


app = create_app()
