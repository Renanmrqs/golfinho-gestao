from datetime import UTC, datetime
from uuid import uuid4

from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy.orm import Session

from app.acesso import perfil_autorizado
from app.bootstrap_perfis import cadastrar_perfis
from app.config import Settings
from app.database import get_session
from app.main import create_app
from app.models import Perfil
from app.routes import historico as rota_historico
from app.schemas.historico import ItemHistoricoPublico
from app.senhas import gerar_hash


def test_rota_historico_exige_autenticacao_e_valida_parametros(monkeypatch):
    config = Settings(
        _env_file=None,
        database_url=None,
        access_password_hash=SecretStr("scrypt-v1$a$b"),
    )
    app = create_app(config)

    def sessao_falsa():
        yield None

    app.dependency_overrides[get_session] = sessao_falsa

    with TestClient(app) as client:
        assert client.get("/api/v1/historico").status_code == 401

    perfil = Perfil(id=uuid4(), nome="Elian", ativo=True)
    app.dependency_overrides[perfil_autorizado] = lambda: perfil
    monkeypatch.setattr(
        rota_historico,
        "listar_eventos",
        lambda db, modulo="todos", limite=50: [
            ItemHistoricoPublico(
                id=uuid4(),
                modulo="despesas",
                registro_id=uuid4(),
                acao="criar",
                perfil_id=perfil.id,
                perfil_nome="Elian",
                ocorrido_em=datetime.now(UTC),
                antes=None,
                depois={"descricao": "Gelo", "valor_centavos": 5000},
            )
        ],
    )

    with TestClient(app) as client:
        resp = client.get("/api/v1/historico")
        assert resp.status_code == 200
        assert resp.json()[0]["perfil_nome"] == "Elian"
        assert client.get("/api/v1/historico", params={"limite": 101}).status_code == 422
        assert client.get("/api/v1/historico", params={"modulo": "invalido"}).status_code == 422


def test_historico_lista_eventos_com_nome_do_perfil_no_postgres(connection):
    conn, _ = connection
    cadastrar_perfis(conn)
    senha = "somente-teste-ficticio"
    config = Settings(
        _env_file=None,
        database_url=None,
        access_password_hash=SecretStr(gerar_hash(senha)),
        auth_cookie_secure=False,
    )
    app = create_app(config)

    def banco_teste():
        with Session(bind=conn, join_transaction_mode="create_savepoint") as db:
            yield db

    app.dependency_overrides[get_session] = banco_teste
    origem = {"Origin": "http://localhost:5173", "X-Golfinho-Request": "1"}

    with TestClient(app) as client:
        assert (
            client.post("/api/v1/acesso/entrar", json={"senha": senha}, headers=origem).status_code
            == 200
        )
        perfil = client.get("/api/v1/acesso/perfis").json()[0]
        assert (
            client.put(
                "/api/v1/acesso/perfil", json={"perfil_id": perfil["id"]}, headers=origem
            ).status_code
            == 200
        )
        assert (
            client.post(
                "/api/v1/despesas",
                json={"data": "2026-11-28", "descricao": "Gelo escama", "valor_centavos": 8500},
                headers=origem,
            ).status_code
            == 201
        )

        todos = client.get("/api/v1/historico").json()
        assert len(todos) == 1
        assert todos[0]["modulo"] == "despesas"
        assert todos[0]["acao"] == "criar"
        assert todos[0]["perfil_nome"] == perfil["nome"]
        assert client.get("/api/v1/historico", params={"modulo": "fechamentos"}).json() == []
