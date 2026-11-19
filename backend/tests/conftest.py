import os
from pathlib import Path
from uuid import uuid4

import pytest
from alembic.config import Config
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

from alembic import command


@pytest.fixture
def connection():
    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("Configure TEST_DATABASE_URL para executar integração PostgreSQL.")
    parsed = make_url(url)
    local = parsed.host in {"localhost", "127.0.0.1"} and parsed.database == "golfinho_test"
    if not local and os.getenv("TEST_ALLOW_REMOTE_DATABASE") != "1":
        pytest.fail("Banco remoto exige TEST_ALLOW_REMOTE_DATABASE=1 e base de desenvolvimento.")
    if parsed.drivername not in {"postgresql", "postgresql+psycopg"}:
        pytest.fail("Integração exige PostgreSQL/psycopg.")
    engine = create_engine(
        parsed.set(drivername="postgresql+psycopg"),
        connect_args={"connect_timeout": 10},
        hide_parameters=True,
    )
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
            assert (
                conn.execute(
                    text("SELECT count(*) FROM pg_namespace WHERE nspname = :schema"),
                    {"schema": schema},
                ).scalar_one()
                == 0
            )
    finally:
        engine.dispose()
