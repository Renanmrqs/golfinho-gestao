from collections.abc import Generator

from fastapi import HTTPException, Request
from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL, Engine, make_url
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.config import Settings


def database_url(settings: Settings) -> URL:
    if settings.database_url is None:
        raise ValueError("Configure DATABASE_URL no ambiente local antes de usar o banco.")
    return make_url(settings.database_url.get_secret_value()).set(drivername="postgresql+psycopg")


class Database:
    def __init__(self, settings: Settings) -> None:
        opcoes_pool = (
            {"poolclass": NullPool}
            if settings.database_null_pool
            else {"pool_pre_ping": True, "pool_size": 5, "max_overflow": 0, "pool_timeout": 5}
        )
        self.engine: Engine = create_engine(
            database_url(settings),
            connect_args={"connect_timeout": 5},
            hide_parameters=True,
            **opcoes_pool,
        )
        self.sessions = sessionmaker(bind=self.engine, expire_on_commit=False)
        self._migracao_0005_verificada = False

    def garantir_migracao_0005(self) -> None:
        if self._migracao_0005_verificada:
            return
        with self.engine.begin() as conn:
            tem_alembic = conn.execute(
                text("SELECT to_regclass('public.alembic_version')")
            ).scalar()
            if tem_alembic is not None:
                versao = conn.execute(
                    text("SELECT version_num FROM public.alembic_version LIMIT 1")
                ).scalar()
                if versao == "0004":
                    conn.execute(
                        text(
                            "ALTER TABLE public.fechamentos "
                            "ADD COLUMN IF NOT EXISTS apenas_total BOOLEAN NOT NULL DEFAULT false"
                        )
                    )
                    conn.execute(
                        text(
                            """
                            DO $$
                            BEGIN
                              IF NOT EXISTS (
                                SELECT 1 FROM pg_constraint
                                WHERE conname = 'ck_fechamentos_apenas_total_sem_parcelas'
                              ) THEN
                                ALTER TABLE public.fechamentos
                                  ADD CONSTRAINT ck_fechamentos_apenas_total_sem_parcelas
                                  CHECK (
                                    (NOT apenas_total)
                                    OR (pix_centavos = 0 AND cartao_centavos = 0)
                                  );
                              END IF;
                            END $$;
                            """
                        )
                    )
                    conn.execute(
                        text(
                            "UPDATE public.alembic_version "
                            "SET version_num = '0005' WHERE version_num = '0004'"
                        )
                    )
        self._migracao_0005_verificada = True

    def close(self) -> None:
        self.engine.dispose()


def obter_database_request(request: Request) -> Database | None:
    obter = getattr(request.app.state, "obter_database", None)
    if callable(obter):
        return obter()
    return getattr(request.app.state, "database", None)


def get_session(request: Request) -> Generator[Session]:
    database = obter_database_request(request)
    if database is None:
        raise HTTPException(status_code=503, detail="Banco indisponível.")
    database.garantir_migracao_0005()
    # O serviço fará begin/commit/rollback; fechar também libera uma transação interrompida.
    with database.sessions() as session:
        yield session
