"""Integração opt-in em schema isolado, com liberação explícita para banco remoto."""

from datetime import UTC, date, datetime
from uuid import uuid4

import pytest
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from sqlalchemy import insert, select, text, update
from sqlalchemy.exc import IntegrityError

from alembic import command
from app.bootstrap_perfis import NOMES_PERFIS, cadastrar_perfis
from app.models import Base, EventoFechamento, Fechamento, Perfil


def test_migracao_corresponde_aos_modelos_e_reverte_em_schema_descartavel(connection):
    conn, config = connection
    assert compare_metadata(MigrationContext.configure(conn), Base.metadata) == []
    command.downgrade(config, "base")
    assert conn.execute(text("SELECT to_regclass('fechamentos')")).scalar() is None


def test_cadastro_inicial_nao_duplica_nem_reativa_perfis(connection):
    conn, _ = connection
    conn.execute(insert(Perfil).values(nome=NOMES_PERFIS[0], ativo=False))
    assert cadastrar_perfis(conn) == 3
    assert cadastrar_perfis(conn) == 0
    registros = conn.execute(select(Perfil.nome, Perfil.ativo)).all()
    assert {nome for nome, _ in registros} == set(NOMES_PERFIS)
    assert len(registros) == 4
    assert dict(registros)[NOMES_PERFIS[0]] is False


def test_restricoes_financeiras_unicidade_e_recadastro_apos_exclusao(connection):
    conn, _ = connection
    perfil_id = uuid4()
    conn.execute(insert(Perfil).values(id=perfil_id, nome="Perfil fictício"))
    dados = {
        "data": date(2026, 11, 9),
        "dinheiro_centavos": 1000,
        "pix_centavos": 2000,
        "cartao_centavos": 3000,
        "criado_por_id": perfil_id,
        "atualizado_por_id": perfil_id,
    }
    registro_id = uuid4()
    conn.execute(insert(Fechamento).values(id=registro_id, **dados))
    conn.execute(
        insert(EventoFechamento).values(
            fechamento_id=registro_id,
            acao="criar",
            perfil_id=perfil_id,
            sessao_referencia=uuid4(),
            antes=None,
            depois={"dinheiro_centavos": 1000, "pix_centavos": 2000, "cartao_centavos": 3000},
        )
    )
    evento = conn.execute(select(EventoFechamento.depois)).scalar_one()
    assert sum(evento.values()) == 6000
    casos = [
        ({}, "uq_fechamentos_data_ativa"),
        (
            {"data": date(2026, 11, 10), "dinheiro_centavos": -1},
            "ck_fechamentos_dinheiro_nao_negativo",
        ),
        (
            {"data": date(2026, 11, 10), "pix_centavos": 9007199254740991},
            "ck_fechamentos_total_seguro",
        ),
    ]
    for alteracao, restricao in casos:
        with pytest.raises(IntegrityError) as erro, conn.begin_nested():
            conn.execute(insert(Fechamento).values(id=uuid4(), **(dados | alteracao)))
        assert erro.value.orig.diag.constraint_name == restricao
    conn.execute(
        update(Fechamento)
        .where(Fechamento.id == registro_id)
        .values(
            excluido_em=datetime.now(UTC),
            excluido_por_id=perfil_id,
        )
    )
    conn.execute(insert(Fechamento).values(id=uuid4(), **dados))
    ativos = conn.execute(select(Fechamento.id).where(Fechamento.excluido_em.is_(None))).all()
    assert len(ativos) == 1
