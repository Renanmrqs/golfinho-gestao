from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.acesso import Banco, perfil_autorizado
from app.models import Perfil
from app.schemas.historico import FiltroModuloHistorico, ItemHistoricoPublico
from app.services.historico import listar_eventos

router = APIRouter(prefix="/api/v1/historico", tags=["Histórico"])
PerfilAtivo = Annotated[Perfil, Depends(perfil_autorizado)]


@router.get("", response_model=list[ItemHistoricoPublico])
def listar(
    db: Banco,
    perfil: PerfilAtivo,
    modulo: FiltroModuloHistorico = "todos",
    limite: Annotated[int, Query(ge=1, le=100)] = 50,
):
    return listar_eventos(db, modulo=modulo, limite=limite)
