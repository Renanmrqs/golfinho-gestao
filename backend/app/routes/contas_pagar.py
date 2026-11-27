from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from app.acesso import Acesso, Banco, perfil_autorizado, validar_origem
from app.models import Perfil
from app.schemas.contas_pagar import (
    ContaPagarPublica,
    CriarContaPagar,
    EditarContaPagar,
    RegistrarPagamentoConta,
    SituacaoConta,
)
from app.schemas.financeiro import DataOperacional, Versao, hoje_brasil
from app.services import contas_pagar as servico

router = APIRouter(prefix="/api/v1/contas-pagar", tags=["Contas a pagar"])
PerfilAtivo = Annotated[Perfil, Depends(perfil_autorizado)]
mutacao = [Depends(validar_origem)]


@router.get("", response_model=list[ContaPagarPublica])
def listar(
    db: Banco,
    perfil: PerfilAtivo,
    inicio: DataOperacional | None = None,
    fim: DataOperacional | None = None,
    situacao: SituacaoConta | None = None,
):
    if inicio and fim and inicio > fim:
        raise HTTPException(status_code=422, detail="O início deve ser anterior ou igual ao fim.")
    hoje = hoje_brasil()
    contas = servico.listar(db, inicio=inicio, fim=fim, situacao=situacao, hoje=hoje)
    return [ContaPagarPublica.de_modelo(conta, hoje) for conta in contas]


@router.get("/{id}", response_model=ContaPagarPublica)
def obter(id: UUID, db: Banco, perfil: PerfilAtivo):
    return ContaPagarPublica.de_modelo(servico.obter(db, id))


@router.post("", dependencies=mutacao, status_code=201, response_model=ContaPagarPublica)
def criar(dados: CriarContaPagar, db: Banco, perfil: PerfilAtivo, sessao: Acesso):
    return ContaPagarPublica.de_modelo(servico.criar(db, dados, perfil.id, sessao.id))


@router.put("/{id}", dependencies=mutacao, response_model=ContaPagarPublica)
def editar(id: UUID, dados: EditarContaPagar, db: Banco, perfil: PerfilAtivo, sessao: Acesso):
    return ContaPagarPublica.de_modelo(servico.editar(db, id, dados, perfil.id, sessao.id))


@router.post("/{id}/pagamento", dependencies=mutacao, response_model=ContaPagarPublica)
def pagar(id: UUID, dados: RegistrarPagamentoConta, db: Banco, perfil: PerfilAtivo, sessao: Acesso):
    hoje = hoje_brasil()
    conta = servico.pagar(db, id, dados, perfil.id, sessao.id, hoje=hoje)
    return ContaPagarPublica.de_modelo(conta, hoje)


@router.delete("/{id}/pagamento", dependencies=mutacao, response_model=ContaPagarPublica)
def desfazer_pagamento(id: UUID, versao: Versao, db: Banco, perfil: PerfilAtivo, sessao: Acesso):
    conta = servico.desfazer_pagamento(db, id, versao, perfil.id, sessao.id)
    return ContaPagarPublica.de_modelo(conta)


@router.delete("/{id}", dependencies=mutacao, status_code=204)
def excluir(id: UUID, versao: Versao, db: Banco, perfil: PerfilAtivo, sessao: Acesso):
    servico.excluir(db, id, versao, perfil.id, sessao.id)
