from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Despesa, EventoDespesa
from app.schemas.despesas import CriarDespesa, DespesaPublica, EditarDespesa


class DespesaAusente(Exception):
    pass


class VersaoDespesaDesatualizada(Exception):
    pass


def despesas_ativas():
    return select(Despesa).where(Despesa.excluido_em.is_(None))


def estado(despesa: Despesa) -> dict:
    return {
        **DespesaPublica.model_validate(despesa).model_dump(mode="json"),
        "excluido_em": despesa.excluido_em.isoformat() if despesa.excluido_em else None,
        "excluido_por_id": str(despesa.excluido_por_id) if despesa.excluido_por_id else None,
    }


def gravar(
    db: Session,
    despesa: Despesa,
    sessao_id: UUID,
    acao: Literal["criar", "editar", "excluir"],
    antes: dict | None = None,
) -> None:
    db.flush()
    db.add(
        EventoDespesa(
            despesa_id=despesa.id,
            perfil_id=despesa.atualizado_por_id,
            sessao_referencia=sessao_id,
            acao=acao,
            antes=antes,
            depois=estado(despesa),
        )
    )
    db.commit()


def criar(db: Session, dados: CriarDespesa, perfil_id: UUID, sessao_id: UUID) -> Despesa:
    despesa = Despesa(**dados.model_dump(), criado_por_id=perfil_id, atualizado_por_id=perfil_id)
    db.add(despesa)
    gravar(db, despesa, sessao_id, "criar")
    return despesa


def buscar_para_alterar(db: Session, id: UUID, versao: int) -> Despesa:
    despesa = db.scalar(despesas_ativas().where(Despesa.id == id).with_for_update())
    if despesa is None:
        raise DespesaAusente
    if despesa.versao != versao:
        raise VersaoDespesaDesatualizada
    return despesa


def registrar_atualizacao(despesa: Despesa, perfil_id: UUID) -> None:
    despesa.versao += 1
    despesa.atualizado_em = datetime.now(UTC)
    despesa.atualizado_por_id = perfil_id


def editar(
    db: Session, id: UUID, dados: EditarDespesa, perfil_id: UUID, sessao_id: UUID
) -> Despesa:
    despesa = buscar_para_alterar(db, id, dados.versao)
    antes = estado(despesa)
    despesa.data = dados.data
    despesa.descricao = dados.descricao
    despesa.valor_centavos = dados.valor_centavos
    registrar_atualizacao(despesa, perfil_id)
    gravar(db, despesa, sessao_id, "editar", antes)
    return despesa


def excluir(db: Session, id: UUID, versao: int, perfil_id: UUID, sessao_id: UUID) -> None:
    despesa = buscar_para_alterar(db, id, versao)
    antes = estado(despesa)
    registrar_atualizacao(despesa, perfil_id)
    despesa.excluido_em = despesa.atualizado_em
    despesa.excluido_por_id = perfil_id
    gravar(db, despesa, sessao_id, "excluir", antes)
