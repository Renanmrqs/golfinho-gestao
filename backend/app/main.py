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
from app.routes.despesas import router as despesas_router
from app.routes.fechamentos import router as fechamentos_router
from app.routes.health import router as health_router
from app.services.despesas import DespesaAusente, VersaoDespesaDesatualizada
from app.services.fechamentos import DataOcupada, FechamentoAusente, VersaoDesatualizada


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
        description="API de acesso, fechamentos diários e despesas em desenvolvimento.",
        version="0.1.0",
        lifespan=lifespan,
    )
    app.include_router(health_router)
    app.state.config = config
    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.auth_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE"],
        allow_headers=["Content-Type", "X-Golfinho-Request"],
    )
    app.include_router(acesso_router)
    app.include_router(fechamentos_router)
    app.include_router(despesas_router)

    @app.middleware("http")
    async def impedir_cache_da_api(request, call_next):
        response = await call_next(request)
        if request.url.path.startswith("/api/v1/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.exception_handler(RequestValidationError)
    async def dados_invalidos(request, erro):
        # O erro padrão inclui o valor recebido, que pode ser uma senha inválida.
        return JSONResponse(status_code=422, content={"detail": "Dados inválidos."})

    @app.exception_handler(DataOcupada)
    async def data_ocupada(request, erro):
        return JSONResponse(
            status_code=409,
            content={"detail": "Já existe um fechamento nesta data. Abra o registro para editar."},
        )

    @app.exception_handler(FechamentoAusente)
    async def fechamento_ausente(request, erro):
        return JSONResponse(status_code=404, content={"detail": "Fechamento não encontrado."})

    @app.exception_handler(VersaoDesatualizada)
    async def versao_desatualizada(request, erro):
        return JSONResponse(
            status_code=409,
            content={"detail": "O fechamento foi alterado. Atualize a lista e tente novamente."},
        )

    @app.exception_handler(DespesaAusente)
    async def despesa_ausente(request, erro):
        return JSONResponse(status_code=404, content={"detail": "Despesa não encontrada."})

    @app.exception_handler(VersaoDespesaDesatualizada)
    async def versao_despesa_desatualizada(request, erro):
        return JSONResponse(
            status_code=409,
            content={"detail": "A despesa foi alterada. Atualize a lista e tente novamente."},
        )

    @app.exception_handler(SQLAlchemyError)
    async def banco_indisponivel(request, erro):
        return JSONResponse(
            status_code=503, content={"detail": "Banco indisponível. Tente novamente."}
        )

    return app


app = create_app()
