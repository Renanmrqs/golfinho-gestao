from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from app.acesso import Acesso, Banco, perfil_autorizado, validar_origem
from app.models import Fechamento, Perfil
from app.schemas.fechamentos import (
    CriarFechamento,
    EditarFechamento,
    FechamentoPublico,
)
from app.schemas.financeiro import DataOperacional, Versao
from app.services import fechamentos as servico
from app.services.notificacoes import notificar_fechamento_salvo

router = APIRouter(prefix="/api/v1/fechamentos", tags=["Fechamentos"])
PerfilAtivo = Annotated[Perfil, Depends(perfil_autorizado)]
mutacao = [Depends(validar_origem)]


@router.get("", response_model=list[FechamentoPublico])
def listar(
    db: Banco,
    perfil: PerfilAtivo,
    inicio: DataOperacional | None = None,
    fim: DataOperacional | None = None,
):
    if inicio and fim and inicio > fim:
        raise HTTPException(status_code=422, detail="O início deve ser anterior ou igual ao fim.")
    consulta = servico.fechamentos_ativos()
    if inicio:
        consulta = consulta.where(Fechamento.data >= inicio)
    if fim:
        consulta = consulta.where(Fechamento.data <= fim)
    return db.scalars(consulta.order_by(Fechamento.data.desc())).all()


@router.post("", dependencies=mutacao, status_code=201, response_model=FechamentoPublico)
def criar(
    dados: CriarFechamento,
    db: Banco,
    perfil: PerfilAtivo,
    sessao: Acesso,
    notificar: bool = True,
):
    criado = servico.criar(db, dados, perfil, sessao)
    if notificar:
        notificar_fechamento_salvo(db, criado, perfil, editado=False)
    return criado


@router.put("/{id}", dependencies=mutacao, response_model=FechamentoPublico)
def editar(
    id: UUID,
    dados: EditarFechamento,
    db: Banco,
    perfil: PerfilAtivo,
    sessao: Acesso,
    notificar: bool = True,
):
    atualizado = servico.editar(db, id, dados, perfil, sessao)
    if notificar:
        notificar_fechamento_salvo(db, atualizado, perfil, editado=True)
    return atualizado


@router.delete("/{id}", dependencies=mutacao, status_code=204)
def excluir(id: UUID, versao: Versao, db: Banco, perfil: PerfilAtivo, sessao: Acesso):
    servico.excluir(db, id, versao, perfil, sessao)
