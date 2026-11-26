from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from app.acesso import Acesso, Banco, perfil_autorizado, validar_origem
from app.models import Despesa, Perfil
from app.schemas.despesas import CriarDespesa, DespesaPublica, EditarDespesa
from app.schemas.financeiro import DataOperacional, Versao
from app.services import despesas as servico

router = APIRouter(prefix="/api/v1/despesas", tags=["Despesas"])
PerfilAtivo = Annotated[Perfil, Depends(perfil_autorizado)]
mutacao = [Depends(validar_origem)]


@router.get("", response_model=list[DespesaPublica])
def listar(
    db: Banco,
    perfil: PerfilAtivo,
    inicio: DataOperacional | None = None,
    fim: DataOperacional | None = None,
):
    if inicio and fim and inicio > fim:
        raise HTTPException(status_code=422, detail="O início deve ser anterior ou igual ao fim.")
    consulta = servico.despesas_ativas()
    if inicio:
        consulta = consulta.where(Despesa.data >= inicio)
    if fim:
        consulta = consulta.where(Despesa.data <= fim)
    return db.scalars(consulta.order_by(Despesa.data.desc(), Despesa.id.desc())).all()


@router.post("", dependencies=mutacao, status_code=201, response_model=DespesaPublica)
def criar(dados: CriarDespesa, db: Banco, perfil: PerfilAtivo, sessao: Acesso):
    return servico.criar(db, dados, perfil.id, sessao.id)


@router.put("/{id}", dependencies=mutacao, response_model=DespesaPublica)
def editar(id: UUID, dados: EditarDespesa, db: Banco, perfil: PerfilAtivo, sessao: Acesso):
    return servico.editar(db, id, dados, perfil.id, sessao.id)


@router.delete("/{id}", dependencies=mutacao, status_code=204)
def excluir(id: UUID, versao: Versao, db: Banco, perfil: PerfilAtivo, sessao: Acesso):
    servico.excluir(db, id, versao, perfil.id, sessao.id)
