from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from app.acesso import Banco, perfil_autorizado, validar_origem
from app.models import Perfil
from app.schemas.notificacoes import (
    ChavePublicaPush,
    PedidoTestePush,
    RemoverInscricaoPush,
    ResultadoPush,
    SalvarInscricaoPush,
)
from app.services import notificacoes as servico

router = APIRouter(prefix="/api/v1/notificacoes", tags=["Notificações Push"])
PerfilAtivo = Annotated[Perfil, Depends(perfil_autorizado)]
mutacao = [Depends(validar_origem)]


@router.get("/chave-publica", response_model=ChavePublicaPush)
def obter_chave_publica(db: Banco, perfil: PerfilAtivo):
    vapid = servico.obter_ou_criar_vapid(db)
    return {"chave_publica": vapid.chave_publica}


@router.post("/inscricoes", dependencies=mutacao, status_code=201)
def inscrever(dados: SalvarInscricaoPush, db: Banco, perfil: PerfilAtivo):
    try:
        servico.registrar_inscricao(db, dados, perfil.id)
    except ValueError as erro:
        raise HTTPException(status_code=422, detail=str(erro)) from erro
    return {"ok": True}


@router.post("/desativar", dependencies=mutacao, status_code=204)
def desativar(dados: RemoverInscricaoPush, db: Banco, perfil: PerfilAtivo):
    servico.remover_inscricao(db, dados.endpoint)


@router.post("/teste", dependencies=mutacao, response_model=ResultadoPush)
def testar(dados: PedidoTestePush, db: Banco, perfil: PerfilAtivo):
    enviados = servico.enviar_teste(db, perfil, endpoint=dados.endpoint)
    return {"enviados": enviados}
