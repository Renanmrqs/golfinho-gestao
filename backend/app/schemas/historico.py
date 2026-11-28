from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel

ModuloEvento = Literal["fechamentos", "despesas", "contas"]
FiltroModuloHistorico = Literal["todos", "fechamentos", "despesas", "contas"]


class ItemHistoricoPublico(BaseModel):
    id: UUID
    modulo: ModuloEvento
    registro_id: UUID
    acao: str
    perfil_id: UUID
    perfil_nome: str
    ocorrido_em: datetime
    antes: dict | None
    depois: dict
