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
        self._migracoes_verificadas = False

    def garantir_migracoes_recentes(self) -> None:
        if self._migracoes_verificadas:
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
                    versao = "0005"

                if versao == "0005":
                    conn.execute(
                        text(
                            """
                            CREATE TABLE IF NOT EXISTS public.configuracao_push (
                              id INTEGER NOT NULL,
                              chave_publica VARCHAR(128) NOT NULL,
                              chave_privada_pem TEXT NOT NULL,
                              criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
                              CONSTRAINT pk_configuracao_push PRIMARY KEY (id),
                              CONSTRAINT ck_configuracao_push_registro_unico CHECK (id = 1)
                            )
                            """
                        )
                    )
                    conn.execute(
                        text(
                            """
                            CREATE TABLE IF NOT EXISTS public.inscricoes_push (
                              id UUID NOT NULL,
                              endpoint TEXT NOT NULL,
                              p256dh VARCHAR(128) NOT NULL,
                              auth VARCHAR(64) NOT NULL,
                              perfil_id UUID NOT NULL,
                              criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
                              atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
                              CONSTRAINT pk_inscricoes_push PRIMARY KEY (id),
                              CONSTRAINT uq_inscricoes_push_endpoint UNIQUE (endpoint),
                              CONSTRAINT fk_inscricoes_push_perfil_id_perfis
                                FOREIGN KEY (perfil_id) REFERENCES public.perfis (id)
                                ON DELETE RESTRICT
                            )
                            """
                        )
                    )
                    conn.execute(
                        text(
                            "UPDATE public.alembic_version "
                            "SET version_num = '0006' WHERE version_num = '0005'"
                        )
                    )
                    versao = "0006"

                if versao == "0006":
                    conn.execute(
                        text(
                            "ALTER TABLE public.despesas "
                            "ADD COLUMN IF NOT EXISTS apenas_mes BOOLEAN NOT NULL DEFAULT false"
                        )
                    )
                    conn.execute(
                        text(
                            """
                            DO $$
                            BEGIN
                              IF NOT EXISTS (
                                SELECT 1 FROM pg_constraint
                                WHERE conname = 'ck_despesas_apenas_mes_dia_primeiro'
                              ) THEN
                                ALTER TABLE public.despesas
                                  ADD CONSTRAINT ck_despesas_apenas_mes_dia_primeiro
                                  CHECK (
                                    (NOT apenas_mes)
                                    OR (EXTRACT(DAY FROM data) = 1)
                                  );
                              END IF;
                            END $$;
                            """
                        )
                    )
                    conn.execute(
                        text(
                            "UPDATE public.alembic_version "
                            "SET version_num = '0007' WHERE version_num = '0006'"
                        )
                    )
                    versao = "0007"

                if versao == "0007":
                    conn.execute(
                        text(
                            "ALTER TABLE public.fechamentos "
                            "ADD COLUMN IF NOT EXISTS observacao VARCHAR(160)"
                        )
                    )
                    conn.execute(
                        text(
                            "UPDATE public.alembic_version "
                            "SET version_num = '0008' WHERE version_num = '0007'"
                        )
                    )
        self._migracoes_verificadas = True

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
    database.garantir_migracoes_recentes()
    # O serviço fará begin/commit/rollback; fechar também libera uma transação interrompida.
    with database.sessions() as session:
        yield session
