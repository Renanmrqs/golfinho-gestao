"""Cadastro inicial explícito: execute com python -m app.bootstrap_perfis."""

from sqlalchemy import Connection, create_engine, insert, select, text
from sqlalchemy.exc import SQLAlchemyError

from app.config import Settings
from app.database import database_url
from app.models import Perfil

NOMES_PERFIS = ("Renan", "Jean", "Vonei", "Elian")


def cadastrar_perfis(connection: Connection) -> int:
    """Requer transação do chamador; preserva perfis e não reativa cadastros existentes."""
    # Serializa execuções deste cadastro, inclusive em computadores diferentes.
    connection.execute(text("LOCK TABLE perfis IN SHARE ROW EXCLUSIVE MODE"))
    existentes = set(connection.execute(select(Perfil.nome)).scalars())
    novos = [nome for nome in NOMES_PERFIS if nome not in existentes]
    if novos:
        connection.execute(insert(Perfil), [{"nome": nome} for nome in novos])
    return len(novos)


def main() -> int:
    engine = None
    try:
        engine = create_engine(
            database_url(Settings()),
            connect_args={"connect_timeout": 10},
            hide_parameters=True,
        )
        with engine.begin() as connection:
            criados = cadastrar_perfis(connection)
        print(f"Cadastro concluído: {criados} perfil(is) criado(s).")
        print("Perfis previstos: " + ", ".join(NOMES_PERFIS))
        return 0
    except (SQLAlchemyError, ValueError):
        print("Cadastro não concluído. Confira conexão, permissões e migração do banco.")
        return 1
    finally:
        if engine is not None:
            engine.dispose()


if __name__ == "__main__":
    raise SystemExit(main())
