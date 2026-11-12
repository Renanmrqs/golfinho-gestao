from collections.abc import Generator

from fastapi import HTTPException, Request
from sqlalchemy import create_engine
from sqlalchemy.engine import URL, Engine, make_url
from sqlalchemy.orm import Session, sessionmaker

from app.config import Settings


def database_url(settings: Settings) -> URL:
    if settings.database_url is None:
        raise ValueError("Configure DATABASE_URL no ambiente local antes de usar o banco.")
    return make_url(settings.database_url.get_secret_value()).set(drivername="postgresql+psycopg")


class Database:
    def __init__(self, settings: Settings) -> None:
        self.engine: Engine = create_engine(
            database_url(settings),
            pool_pre_ping=True,
            pool_size=5,
            max_overflow=0,
            pool_timeout=5,
            connect_args={"connect_timeout": 5},
            hide_parameters=True,
        )
        self.sessions = sessionmaker(bind=self.engine, expire_on_commit=False)

    def close(self) -> None:
        self.engine.dispose()


def get_session(request: Request) -> Generator[Session]:
    database: Database | None = request.app.state.database
    if database is None:
        raise HTTPException(status_code=503, detail="Banco indisponível.")
    # O serviço fará begin/commit/rollback; fechar também libera uma transação interrompida.
    with database.sessions() as session:
        yield session
