"""Integração opt-in: somente localhost/golfinho_test, em schema isolado revertido ao final."""

import os
from datetime import UTC, date, datetime
from pathlib import Path
from uuid import uuid4

import pytest
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import create_engine, insert, select, text, update
from sqlalchemy.engine import make_url
from sqlalchemy.exc import IntegrityError

from alembic import command
from app.models import Base, Fechamento, Perfil


@pytest.fixture
def connection():
    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("Configure TEST_DATABASE_URL para executar integração PostgreSQL.")
    parsed = make_url(url)
    if parsed.host not in {"localhost", "127.0.0.1"} or parsed.database != "golfinho_test":
        pytest.fail("Integração aceita somente PostgreSQL local na base golfinho_test.")
    if parsed.drivername not in {"postgresql", "postgresql+psycopg"}:
        pytest.fail("Integração exige PostgreSQL/psycopg.")
    engine = create_engine(parsed.set(drivername="postgresql+psycopg"))
    try:
        with engine.connect() as conn:
            transaction = conn.begin()
            try:
                schema = f"teste_{uuid4().hex}"
                conn.execute(text(f'CREATE SCHEMA "{schema}"'))
                conn.execute(text(f'SET LOCAL search_path TO "{schema}"'))
                config = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
                config.attributes["connection"] = conn
                command.upgrade(config, "head")
                yield conn, config
            finally:
                transaction.rollback()
    finally:
        engine.dispose()


def test_migracao_corresponde_aos_modelos_e_reverte_em_schema_descartavel(connection):
    conn, config = connection
    assert compare_metadata(MigrationContext.configure(conn), Base.metadata) == []
    command.downgrade(config, "base")
    assert conn.execute(text("SELECT to_regclass('fechamentos')")).scalar() is None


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
