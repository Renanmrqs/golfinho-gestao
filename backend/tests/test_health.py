from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from app.config import Settings
from app.main import create_app


def test_api_e_documentacao_funcionam_sem_banco():
    app = create_app(Settings(_env_file=None, database_url=None))
    with TestClient(app) as client:
        assert client.get("/health").json() == {"status": "ok"}
        assert client.get("/health").status_code == 200
        ready = client.get("/health/ready")
        assert ready.status_code == 503
        assert ready.json() == {"status": "indisponivel"}
        assert client.get("/docs").status_code == 200
        paths = set(client.get("/openapi.json").json()["paths"])
        assert {"/health", "/health/ready", "/api/v1/acesso/entrar"} <= paths
        assert "/api/v1/fechamentos" in paths
        assert "/api/v1/despesas" in paths
        assert "/api/v1/contas-pagar" in paths
        assert client.get("/api/v1/fechamentos").status_code == 503


def test_prontidao_falha_sem_vazar_detalhes_e_libera_recursos():
    config = Settings(_env_file=None, database_url="postgresql://teste:ficticia@localhost/base")
    with patch("app.main.Database") as factory:
        database = factory.return_value
        database.engine.connect.side_effect = OperationalError("segredo", {}, Exception("interno"))
        with TestClient(create_app(config)) as client:
            response = client.get("/health/ready")
            assert response.status_code == 503
            assert response.json() == {"status": "indisponivel"}
            assert client.get("/health").status_code == 200
        database.close.assert_called_once()


def test_prontidao_consulta_banco_e_retorna_sucesso():
    config = Settings(_env_file=None, database_url="postgresql://teste:ficticia@localhost/base")
    with patch("app.main.Database") as factory:
        connection = MagicMock()
        factory.return_value.engine.connect.return_value.__enter__.return_value = connection
        with TestClient(create_app(config)) as client:
            response = client.get("/health/ready")
            assert response.status_code == 200
            assert response.json() == {"status": "ok"}
        connection.execute.assert_called_once()
