from datetime import UTC, date, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import ContaPagar, EventoContaPagar
from app.schemas.contas_pagar import (
    CriarContaPagar,
    EditarContaPagar,
    RegistrarPagamentoConta,
    SituacaoConta,
)
from app.schemas.financeiro import hoje_brasil

AcaoConta = Literal["criar", "editar", "pagar", "desfazer_pagamento", "excluir"]


class ContaPagarAusente(Exception):
    pass


class VersaoContaDesatualizada(Exception):
    pass


class ContaJaPaga(Exception):
    pass


class ContaNaoPaga(Exception):
    pass


class OperacaoExigeContaAberta(Exception):
    pass


class DataPagamentoFutura(Exception):
    pass


def contas_ativas():
    return select(ContaPagar).where(ContaPagar.excluido_em.is_(None))


def estado(conta: ContaPagar) -> dict:
    return {
        "id": str(conta.id),
        "descricao": conta.descricao,
        "vencimento": conta.vencimento.isoformat(),
        "valor_centavos": conta.valor_centavos,
        "pago_em_data": conta.pago_em_data.isoformat() if conta.pago_em_data else None,
        "pago_por_id": str(conta.pago_por_id) if conta.pago_por_id else None,
        "pago_registrado_em": (
            conta.pago_registrado_em.isoformat() if conta.pago_registrado_em else None
        ),
        "versao": conta.versao,
        "criado_por_id": str(conta.criado_por_id),
        "atualizado_por_id": str(conta.atualizado_por_id),
        "criado_em": conta.criado_em.isoformat(),
        "atualizado_em": conta.atualizado_em.isoformat(),
        "excluido_em": conta.excluido_em.isoformat() if conta.excluido_em else None,
        "excluido_por_id": str(conta.excluido_por_id) if conta.excluido_por_id else None,
    }


def gravar(
    db: Session,
    conta: ContaPagar,
    sessao_id: UUID,
    acao: AcaoConta,
    antes: dict | None = None,
) -> None:
    db.flush()
    db.add(
        EventoContaPagar(
            conta_id=conta.id,
            perfil_id=conta.atualizado_por_id,
            sessao_referencia=sessao_id,
            acao=acao,
            antes=antes,
            depois=estado(conta),
        )
    )
    db.commit()


def listar(
    db: Session,
    inicio: date | None = None,
    fim: date | None = None,
    situacao: SituacaoConta | None = None,
    hoje: date | None = None,
) -> list[ContaPagar]:
    referencia = hoje if hoje is not None else hoje_brasil()
    consulta = contas_ativas()
    if inicio is not None:
        consulta = consulta.where(ContaPagar.vencimento >= inicio)
    if fim is not None:
        consulta = consulta.where(ContaPagar.vencimento <= fim)
    if situacao == "paga":
        consulta = consulta.where(ContaPagar.pago_em_data.is_not(None))
    elif situacao == "vencida":
        consulta = consulta.where(
            ContaPagar.pago_em_data.is_(None), ContaPagar.vencimento < referencia
        )
    elif situacao == "pendente":
        consulta = consulta.where(
            ContaPagar.pago_em_data.is_(None), ContaPagar.vencimento >= referencia
        )
    return list(db.scalars(consulta.order_by(ContaPagar.vencimento.asc(), ContaPagar.id.asc())))


def obter(db: Session, id: UUID) -> ContaPagar:
    conta = db.scalar(contas_ativas().where(ContaPagar.id == id))
    if conta is None:
        raise ContaPagarAusente
    return conta


def criar(db: Session, dados: CriarContaPagar, perfil_id: UUID, sessao_id: UUID) -> ContaPagar:
    conta = ContaPagar(
        **dados.model_dump(),
        criado_por_id=perfil_id,
        atualizado_por_id=perfil_id,
    )
    db.add(conta)
    gravar(db, conta, sessao_id, "criar")
    return conta


def buscar_para_alterar(db: Session, id: UUID, versao: int) -> ContaPagar:
    conta = db.scalar(contas_ativas().where(ContaPagar.id == id).with_for_update())
    if conta is None:
        raise ContaPagarAusente
    if conta.versao != versao:
        raise VersaoContaDesatualizada
    return conta


def registrar_atualizacao(conta: ContaPagar, perfil_id: UUID) -> datetime:
    agora = datetime.now(UTC)
    conta.versao += 1
    conta.atualizado_em = agora
    conta.atualizado_por_id = perfil_id
    return agora


def editar(
    db: Session, id: UUID, dados: EditarContaPagar, perfil_id: UUID, sessao_id: UUID
) -> ContaPagar:
    conta = buscar_para_alterar(db, id, dados.versao)
    if conta.pago_em_data is not None:
        raise OperacaoExigeContaAberta
    antes = estado(conta)
    conta.descricao = dados.descricao
    conta.vencimento = dados.vencimento
    conta.valor_centavos = dados.valor_centavos
    registrar_atualizacao(conta, perfil_id)
    gravar(db, conta, sessao_id, "editar", antes)
    return conta


def pagar(
    db: Session,
    id: UUID,
    dados: RegistrarPagamentoConta,
    perfil_id: UUID,
    sessao_id: UUID,
    hoje: date | None = None,
) -> ContaPagar:
    referencia = hoje if hoje is not None else hoje_brasil()
    if dados.data > referencia:
        raise DataPagamentoFutura
    conta = buscar_para_alterar(db, id, dados.versao)
    if conta.pago_em_data is not None:
        raise ContaJaPaga
    antes = estado(conta)
    agora = registrar_atualizacao(conta, perfil_id)
    conta.pago_em_data = dados.data
    conta.pago_por_id = perfil_id
    conta.pago_registrado_em = agora
    gravar(db, conta, sessao_id, "pagar", antes)
    return conta


def desfazer_pagamento(
    db: Session, id: UUID, versao: int, perfil_id: UUID, sessao_id: UUID
) -> ContaPagar:
    conta = buscar_para_alterar(db, id, versao)
    if conta.pago_em_data is None:
        raise ContaNaoPaga
    antes = estado(conta)
    registrar_atualizacao(conta, perfil_id)
    conta.pago_em_data = None
    conta.pago_por_id = None
    conta.pago_registrado_em = None
    gravar(db, conta, sessao_id, "desfazer_pagamento", antes)
    return conta


def excluir(db: Session, id: UUID, versao: int, perfil_id: UUID, sessao_id: UUID) -> None:
    conta = buscar_para_alterar(db, id, versao)
    if conta.pago_em_data is not None:
        raise OperacaoExigeContaAberta
    antes = estado(conta)
    agora = registrar_atualizacao(conta, perfil_id)
    conta.excluido_em = agora
    conta.excluido_por_id = perfil_id
    gravar(db, conta, sessao_id, "excluir", antes)
