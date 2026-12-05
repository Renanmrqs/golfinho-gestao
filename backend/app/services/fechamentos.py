from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import EventoFechamento, Fechamento, Perfil, Sessao
from app.schemas.fechamentos import CriarFechamento, EditarFechamento, FechamentoPublico


class DataOcupada(Exception):
    pass


class FechamentoAusente(Exception):
    pass


class VersaoDesatualizada(Exception):
    pass


def fechamentos_ativos():
    return select(Fechamento).where(Fechamento.excluido_em.is_(None))


def estado(fechamento: Fechamento) -> dict:
    return {
        **FechamentoPublico.model_validate(fechamento).model_dump(mode="json"),
        "excluido_em": fechamento.excluido_em.isoformat() if fechamento.excluido_em else None,
        "excluido_por_id": str(fechamento.excluido_por_id) if fechamento.excluido_por_id else None,
    }


def gravar(
    db: Session,
    fechamento: Fechamento,
    perfil: Perfil,
    sessao: Sessao,
    acao: Literal["criar", "editar", "excluir"],
    antes: dict | None = None,
) -> None:
    db.flush()
    db.add(
        EventoFechamento(
            fechamento_id=fechamento.id,
            perfil_id=perfil.id,
            sessao_referencia=sessao.id,
            acao=acao,
            antes=antes,
            depois=estado(fechamento),
        )
    )
    db.commit()


def criar(db: Session, dados: CriarFechamento, perfil: Perfil, sessao: Sessao) -> Fechamento:
    fechamento = Fechamento(
        **dados.model_dump(),
        criado_por_id=perfil.id,
        atualizado_por_id=perfil.id,
    )
    db.add(fechamento)
    try:
        gravar(db, fechamento, perfil, sessao, "criar")
    except IntegrityError as erro:
        db.rollback()
        if getattr(getattr(erro.orig, "diag", None), "constraint_name", None) == (
            "uq_fechamentos_data_ativa"
        ):
            raise DataOcupada from erro
        raise
    return fechamento


def buscar_para_alterar(db: Session, id: UUID, versao: int) -> Fechamento:
    fechamento = db.scalar(fechamentos_ativos().where(Fechamento.id == id).with_for_update())
    if fechamento is None:
        raise FechamentoAusente
    if fechamento.versao != versao:
        raise VersaoDesatualizada
    return fechamento


def editar(
    db: Session, id: UUID, dados: EditarFechamento, perfil: Perfil, sessao: Sessao
) -> Fechamento:
    fechamento = buscar_para_alterar(db, id, dados.versao)
    antes = estado(fechamento)
    if dados.data is not None:
        fechamento.data = dados.data
    fechamento.dinheiro_centavos = dados.dinheiro_centavos
    fechamento.pix_centavos = dados.pix_centavos
    fechamento.cartao_centavos = dados.cartao_centavos
    fechamento.apenas_total = dados.apenas_total
    fechamento.observacao = dados.observacao
    fechamento.versao += 1
    fechamento.atualizado_por_id = perfil.id
    fechamento.atualizado_em = datetime.now(UTC)
    try:
        gravar(db, fechamento, perfil, sessao, "editar", antes)
    except IntegrityError as erro:
        db.rollback()
        if getattr(getattr(erro.orig, "diag", None), "constraint_name", None) == (
            "uq_fechamentos_data_ativa"
        ):
            raise DataOcupada from erro
        raise
    return fechamento


def excluir(db: Session, id: UUID, versao: int, perfil: Perfil, sessao: Sessao) -> None:
    fechamento = buscar_para_alterar(db, id, versao)
    antes = estado(fechamento)
    fechamento.versao += 1
    fechamento.atualizado_por_id = perfil.id
    fechamento.atualizado_em = datetime.now(UTC)
    fechamento.excluido_por_id = perfil.id
    fechamento.excluido_em = fechamento.atualizado_em
    gravar(db, fechamento, perfil, sessao, "excluir", antes)
