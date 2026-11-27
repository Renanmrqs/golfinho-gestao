import logging
from typing import Literal

from fastapi import APIRouter, Request, Response
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.database import obter_database_request

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Saúde"])


class Health(BaseModel):
    status: Literal["ok"] = "ok"


class Readiness(BaseModel):
    status: Literal["ok", "indisponivel"]


@router.get("/health", response_model=Health)
def health() -> Health:
    """Confirma somente que a API está respondendo, sem consultar o banco."""
    return Health()


@router.get("/health/ready", response_model=Readiness, responses={503: {"model": Readiness}})
def ready(request: Request, response: Response) -> Readiness:
    """Confere conexão com PostgreSQL; não certifica migrações ou módulos financeiros."""
    database = obter_database_request(request)
    if database is not None:
        try:
            with database.engine.connect() as connection:
                connection.execute(text("SELECT 1"))
            return Readiness(status="ok")
        except SQLAlchemyError:
            # Não imprimir URL, credenciais, SQL ou detalhes do provedor em rota pública.
            logger.warning("Verificação de disponibilidade do banco falhou.")
    response.status_code = 503
    return Readiness(status="indisponivel")
