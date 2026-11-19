from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app.config import Settings
from app.database import Database
from app.routes.acesso import router as acesso_router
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
    app.state.config = config
    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.auth_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT"],
        allow_headers=["Content-Type", "X-Golfinho-Request"],
    )
    app.include_router(acesso_router)

    @app.middleware("http")
    async def impedir_cache_de_acesso(request, call_next):
        response = await call_next(request)
        if request.url.path.startswith("/api/v1/acesso"):
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.exception_handler(RequestValidationError)
    async def dados_invalidos(request, erro):
        # O erro padrão inclui o valor recebido, que pode ser uma senha inválida.
        return JSONResponse(status_code=422, content={"detail": "Dados inválidos."})

    @app.exception_handler(SQLAlchemyError)
    async def banco_indisponivel(request, erro):
        return JSONResponse(
            status_code=503, content={"detail": "Banco indisponível. Tente novamente."}
        )

    return app


app = create_app()
