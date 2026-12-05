from datetime import UTC, date, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import ContaPagar, Despesa, EventoDespesa
from app.schemas.despesas import CriarDespesa, DespesaPublica, EditarDespesa


class DespesaAusente(Exception):
    pass


class VersaoDespesaDesatualizada(Exception):
    pass


class DespesaVinculadaConta(Exception):
    pass


def despesas_ativas():
    return select(Despesa).where(Despesa.excluido_em.is_(None))


def listar_com_contas_pagas(
    db: Session, inicio: date | None = None, fim: date | None = None
) -> list[DespesaPublica]:
    consulta_manuais = despesas_ativas()
    consulta_contas = select(ContaPagar).where(
        ContaPagar.excluido_em.is_(None), ContaPagar.pago_em_data.is_not(None)
    )
    if inicio is not None:
        consulta_manuais = consulta_manuais.where(Despesa.data >= inicio)
        consulta_contas = consulta_contas.where(ContaPagar.pago_em_data >= inicio)
    if fim is not None:
        consulta_manuais = consulta_manuais.where(Despesa.data <= fim)
        consulta_contas = consulta_contas.where(ContaPagar.pago_em_data <= fim)

    manuais = [DespesaPublica.model_validate(item) for item in db.scalars(consulta_manuais)]
    vinculadas = [
        DespesaPublica(
            id=conta.id,
            origem_conta_id=conta.id,
            data=conta.pago_em_data,
            descricao=conta.descricao,
            valor_centavos=conta.valor_centavos,
            versao=conta.versao,
            criado_por_id=conta.criado_por_id,
            atualizado_por_id=conta.atualizado_por_id,
            criado_em=conta.criado_em,
            atualizado_em=conta.atualizado_em,
        )
        for conta in db.scalars(consulta_contas)
        if conta.pago_em_data is not None
    ]
    return sorted([*manuais, *vinculadas], key=lambda item: (item.data, item.id.int), reverse=True)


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
        conta = db.scalar(
            select(ContaPagar.id).where(ContaPagar.id == id, ContaPagar.excluido_em.is_(None))
        )
        if conta is not None:
            raise DespesaVinculadaConta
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
    despesa.apenas_mes = dados.apenas_mes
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
