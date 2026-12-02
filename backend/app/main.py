"""FastAPI application entrypoint for Cineora."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.admin import router as admin_router
from app.api.routes.auth import router as auth_router
from app.api.routes.bookings import router as bookings_router
from app.api.routes.health import router as health_router
from app.api.routes.manager import router as manager_router
from app.api.routes.movies import router as movies_router
from app.api.routes.payments import router as payments_router
from app.api.routes.screens import router as screens_router
from app.api.routes.shows import router as shows_router
from app.api.routes.theatres import router as theatres_router
from app.api.routes.tickets import router as tickets_router
from app.core.config import settings


def create_app() -> FastAPI:
    """Construct and configure the FastAPI application."""
    application = FastAPI(
        title=settings.APP_NAME,
        version="0.1.0",
        description="Cineora — Immersive Movie Ticket Booking & 3D Seat Preview Platform API",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health_router, prefix=settings.API_V1_PREFIX)
    application.include_router(auth_router, prefix=settings.API_V1_PREFIX)
    application.include_router(movies_router, prefix=settings.API_V1_PREFIX)
    application.include_router(theatres_router, prefix=settings.API_V1_PREFIX)
    application.include_router(shows_router, prefix=settings.API_V1_PREFIX)
    application.include_router(screens_router, prefix=settings.API_V1_PREFIX)
    application.include_router(bookings_router, prefix=settings.API_V1_PREFIX)
    application.include_router(payments_router, prefix=settings.API_V1_PREFIX)
    application.include_router(tickets_router, prefix=settings.API_V1_PREFIX)
    application.include_router(manager_router, prefix=settings.API_V1_PREFIX)
    application.include_router(admin_router, prefix=settings.API_V1_PREFIX)

    @application.get("/")
    def root():
        """Root API metadata endpoint."""
        return {
            "name": settings.APP_NAME,
            "tagline": "Your Movie. Your Seat. Your View.",
            "docs": "/docs",
            "health": f"{settings.API_V1_PREFIX}/health",
        }

    return application


app = create_app()
