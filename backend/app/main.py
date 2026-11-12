from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.config import Settings
from app.database import Database
from app.routes.health import router as health_router


def create_app(settings: Settings | None = None) -> FastAPI:
    config = settings if settings is not None else Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        database = Database(config) if config.database_url is not None else None
        app.state.database = database
        try:
            yield
        finally:
            if database is not None:
                database.close()

    app = FastAPI(
        title="Golfinho Gestão — API",
        description="Base local em desenvolvimento. Módulos financeiros ainda não disponíveis.",
        version="0.1.0",
        lifespan=lifespan,
    )
    app.include_router(health_router)
    return app


app = create_app()
