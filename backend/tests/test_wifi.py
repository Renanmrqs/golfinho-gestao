from uuid import uuid4

from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.acesso import perfil_autorizado
from app.config import Settings
from app.main import create_app
from app.models import Perfil


def _app_com_perfil_autorizado(
    wifi_ssid: str | None = None,
    wifi_senha: str | None = None,
):
    config = Settings(
        _env_file=None,
        database_url=None,
        access_password_hash=SecretStr("scrypt-v1$a$b"),
        wifi_ssid=wifi_ssid,
        wifi_senha=SecretStr(wifi_senha) if wifi_senha is not None else None,
    )
    app = create_app(config)
    app.dependency_overrides[perfil_autorizado] = lambda: Perfil(
        id=uuid4(), nome="Elian", ativo=True
    )
    return app


def test_wifi_exige_sessao_autenticada():
    config = Settings(
        _env_file=None,
        database_url=None,
        access_password_hash=SecretStr("scrypt-v1$a$b"),
        wifi_ssid="Peixaria-Visitantes",
        wifi_senha=SecretStr("SenhaFicticia123."),
    )
    client = TestClient(create_app(config))
    resposta = client.get("/api/v1/wifi")
    assert resposta.status_code == 401


def test_wifi_retorna_nao_configurado_sem_variaveis():
    client = TestClient(_app_com_perfil_autorizado())
    resposta = client.get("/api/v1/wifi")
    assert resposta.status_code == 200
    assert resposta.json() == {"configurado": False, "ssid": None, "senha": None}


def test_wifi_retorna_dados_quando_configurado():
    client = TestClient(
        _app_com_perfil_autorizado(
            wifi_ssid="Peixaria-Visitantes",
            wifi_senha="SenhaFicticia123.",
        )
    )
    resposta = client.get("/api/v1/wifi")
    assert resposta.status_code == 200
    assert resposta.headers.get("cache-control") == "no-store"
    assert resposta.json() == {
        "configurado": True,
        "ssid": "Peixaria-Visitantes",
        "senha": "SenhaFicticia123.",
    }
