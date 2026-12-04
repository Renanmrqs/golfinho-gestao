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
from app.routes.contas_pagar import router as contas_pagar_router
from app.routes.despesas import router as despesas_router
from app.routes.fechamentos import router as fechamentos_router
from app.routes.health import router as health_router
from app.routes.historico import router as historico_router
from app.routes.leitor_foto import router as leitor_foto_router
from app.routes.notificacoes import router as notificacoes_router
from app.routes.wifi import router as wifi_router
from app.services.contas_pagar import (
    ContaJaPaga,
    ContaNaoPaga,
    ContaPagarAusente,
    DataPagamentoFutura,
    OperacaoExigeContaAberta,
    VersaoContaDesatualizada,
)
from app.services.despesas import (
    DespesaAusente,
    DespesaVinculadaConta,
    VersaoDespesaDesatualizada,
)
from app.services.fechamentos import DataOcupada, FechamentoAusente, VersaoDesatualizada


def create_app(settings: Settings | None = None) -> FastAPI:
    config = settings if settings is not None else Settings()

    def obter_database() -> Database | None:
        atual: Database | None = getattr(app.state, "database", None)
        if atual is None and config.database_url is not None:
            atual = Database(config)
            app.state.database = atual
        return atual

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        obter_database()
        try:
            yield
        finally:
            if app.state.database is not None:
                app.state.database.close()
                app.state.database = None

    app = FastAPI(
        title="Golfinho Gestão — API",
        description="API de acesso, fechamentos diários, despesas e contas a pagar.",
        version="0.1.0",
        lifespan=lifespan,
        # Evita conflito da telemetria nativa do FastAPI com o opentelemetry do runtime da Vercel.
        telemetry={
            "tracing": False,
            "metrics": False,
            "logs": False,
            "operation_spans": False,
        },
    )
    app.state.database = None
    app.state.obter_database = obter_database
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
    app.include_router(contas_pagar_router)
    app.include_router(historico_router)
    app.include_router(leitor_foto_router)
    app.include_router(notificacoes_router)
    app.include_router(wifi_router)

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

    @app.exception_handler(DespesaVinculadaConta)
    async def despesa_vinculada_conta(request, erro):
        return JSONResponse(
            status_code=409,
            content={
                "detail": (
                    "Esta despesa vem de uma conta paga. Gerencie o pagamento em Contas a pagar."
                )
            },
        )

    @app.exception_handler(ContaPagarAusente)
    async def conta_pagar_ausente(request, erro):
        return JSONResponse(status_code=404, content={"detail": "Conta a pagar não encontrada."})

    @app.exception_handler(VersaoContaDesatualizada)
    async def versao_conta_desatualizada(request, erro):
        return JSONResponse(
            status_code=409,
            content={"detail": "A conta foi alterada. Atualize a lista e tente novamente."},
        )

    @app.exception_handler(ContaJaPaga)
    async def conta_ja_paga(request, erro):
        return JSONResponse(
            status_code=409,
            content={"detail": "Esta conta já está paga. Atualize a lista."},
        )

    @app.exception_handler(ContaNaoPaga)
    async def conta_nao_paga(request, erro):
        return JSONResponse(
            status_code=409,
            content={"detail": "Esta conta não está paga. Atualize a lista."},
        )

    @app.exception_handler(OperacaoExigeContaAberta)
    async def operacao_exige_conta_aberta(request, erro):
        return JSONResponse(
            status_code=409,
            content={"detail": "Desfaça o pagamento antes de editar ou excluir esta conta."},
        )

    @app.exception_handler(DataPagamentoFutura)
    async def data_pagamento_futura(request, erro):
        return JSONResponse(
            status_code=422,
            content={"detail": "A data do pagamento não pode ser futura."},
        )

    @app.exception_handler(SQLAlchemyError)
    async def banco_indisponivel(request, erro):
        return JSONResponse(
            status_code=503, content={"detail": "Banco indisponível. Tente novamente."}
        )

    return app


app = create_app()
