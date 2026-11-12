import pytest
from pydantic import ValidationError

from app.config import Settings
from app.database import database_url


@pytest.fixture(autouse=True)
def sem_configuracao_pessoal(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)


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
