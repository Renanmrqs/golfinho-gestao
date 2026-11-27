import pytest
from pydantic import ValidationError
from sqlalchemy.pool import NullPool, QueuePool

from app.config import Settings
from app.database import Database, database_url


@pytest.fixture(autouse=True)
def sem_configuracao_pessoal(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("VERCEL", raising=False)


def test_sem_banco_permite_iniciar_api_mas_nao_abrir_conexao():
    settings = Settings(_env_file=None, database_url="")
    assert settings.database_url is None
    with pytest.raises(ValueError, match="Configure DATABASE_URL"):
        database_url(settings)


@pytest.mark.parametrize("scheme", ["postgres", "postgresql", "postgresql+psycopg"])
def test_normaliza_driver_preservando_senha_codificada(scheme):
    settings = Settings(_env_file=None, database_url=f"{scheme}://teste:senha%25@localhost/base")
    url = database_url(settings)
    assert url.drivername == "postgresql+psycopg"
    assert url.password == "senha%"


@pytest.mark.parametrize("url", ["invalida", "sqlite:///teste.db", "postgresql://localhost/"])
def test_rejeita_configuracao_incompativel_sem_expor_valor(url):
    with pytest.raises(ValidationError) as erro:
        Settings(_env_file=None, database_url=url)
    assert "input_value" not in str(erro.value)


def test_representacao_de_configuracao_nao_expoe_senha():
    settings = Settings(
        _env_file=None, database_url="postgresql://teste:senha_ficticia@localhost/base"
    )
    assert "senha_ficticia" not in repr(settings)


def test_origens_aceitam_url_direta_lista_ou_json_e_rejeitam_curinga():
    unico = Settings(_env_file=None, auth_origins="https://golfinho.vercel.app/")
    assert unico.auth_origins == ["https://golfinho.vercel.app"]

    multiplos = Settings(
        _env_file=None,
        auth_origins="https://golfinho.vercel.app/, http://localhost:5173",
    )
    assert multiplos.auth_origins == ["https://golfinho.vercel.app", "http://localhost:5173"]

    em_json = Settings(_env_file=None, auth_origins='["https://golfinho.vercel.app/"]')
    assert em_json.auth_origins == ["https://golfinho.vercel.app"]

    for invalido in ["*", '["*"]', "", "ftp://invalido.exemplo"]:
        with pytest.raises(ValidationError):
            Settings(_env_file=None, auth_origins=invalido)


def test_null_pool_automatico_na_vercel_sem_conectar(monkeypatch):
    url = "postgresql://teste:ficticia@localhost/base"
    padrao = Database(Settings(_env_file=None, database_url=url))
    assert isinstance(padrao.engine.pool, QueuePool)
    padrao.close()

    monkeypatch.setenv("VERCEL", "1")
    serverless = Database(Settings(_env_file=None, database_url=url))
    assert isinstance(serverless.engine.pool, NullPool)
    serverless.close()
