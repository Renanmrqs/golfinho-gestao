from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.acesso import perfil_autorizado
from app.bootstrap_perfis import cadastrar_perfis
from app.config import Settings
from app.database import get_session
from app.main import create_app
from app.models import Perfil, Sessao, TentativaAcesso
from app.senhas import gerar_hash
from app.services.acesso import hash_token

SENHA = "somente-teste-ficticio"
ORIGEM = {"Origin": "http://localhost:5173", "X-Golfinho-Request": "1"}
ENTRAR = "/api/v1/acesso/entrar"
SESSAO = "/api/v1/acesso/sessao"
PERFIL = "/api/v1/acesso/perfil"


@pytest.fixture(scope="session")
def senha_hash():
    return gerar_hash(SENHA)


@pytest.fixture
def cliente(connection, senha_hash):
    conn, _ = connection
    cadastrar_perfis(conn)
    config = Settings(
        _env_file=None,
        database_url=None,
        access_password_hash=senha_hash,
        auth_cookie_secure=False,
    )
    app = create_app(config)

    def banco_teste():
        with Session(bind=conn, join_transaction_mode="create_savepoint") as db:
            yield db

    app.dependency_overrides[get_session] = banco_teste

    # Prova que a dependência destinada às rotas financeiras exige perfil ativo.
    from typing import Annotated

    from fastapi import Depends

    @app.get("/api/teste-protegido")
    def protegido(perfil: Annotated[Perfil, Depends(perfil_autorizado)]):
        return {"nome": perfil.nome}

    with TestClient(app) as client:
        yield client, conn, config


def login(client):
    return client.post(ENTRAR, json={"senha": SENHA}, headers=ORIGEM)


def test_entrada_selecao_troca_saida_e_cookie_revogado(cliente):
    client, conn, _ = cliente
    assert client.get(SESSAO).status_code == 401
    assert client.get("/api/v1/acesso/perfis").status_code == 401
    resposta = login(client)
    assert resposta.status_code == 200
    assert resposta.headers["cache-control"] == "no-store"
    assert resposta.json()["perfil"] is None
    cookie = client.cookies.get("golfinho_sessao")
    assert "HttpOnly" in resposta.headers["set-cookie"]
    assert "SameSite=strict" in resposta.headers["set-cookie"]
    assert "Path=/api" in resposta.headers["set-cookie"]
    salvo = conn.execute(select(Sessao.token_hash)).scalar_one()
    assert salvo == hash_token(cookie) and salvo != cookie
    assert client.get("/api/teste-protegido").status_code == 403
    perfis = client.get("/api/v1/acesso/perfis").json()
    assert {p["nome"] for p in perfis} == {"Renan", "Jean", "Vonei", "Elian"}
    for perfil in perfis[:2]:
        resposta = client.put(PERFIL, json={"perfil_id": perfil["id"]}, headers=ORIGEM)
        assert resposta.status_code == 200
        assert client.get(SESSAO).json()["perfil"] == perfil
        assert client.get("/api/teste-protegido").json() == {"nome": perfil["nome"]}
    assert client.post("/api/v1/acesso/sair", headers=ORIGEM).status_code == 204
    assert client.get(SESSAO).status_code == 401
    assert client.get(SESSAO, headers={"Cookie": f"golfinho_sessao={cookie}"}).status_code == 401


def test_csrf_e_validacao_nao_expoem_senha(cliente):
    client, _, _ = cliente
    for headers in ({}, {"Origin": "https://outro.exemplo", "X-Golfinho-Request": "1"}):
        assert client.post(ENTRAR, json={"senha": SENHA}, headers=headers).status_code == 403
    segredo = "x" * 257
    resposta = client.post(ENTRAR, json={"senha": segredo}, headers=ORIGEM)
    assert resposta.status_code == 422
    assert segredo not in resposta.text
    assert login(client).status_code == 200
    assert client.put(PERFIL, json={"perfil_id": str(uuid4())}).status_code == 403
    assert client.post("/api/v1/acesso/sair").status_code == 403


def test_limite_de_tentativas_persiste_entre_clientes(cliente):
    client, conn, _ = cliente
    for _ in range(5):
        assert client.post(ENTRAR, json={"senha": "errada"}, headers=ORIGEM).status_code == 401
    assert login(client).status_code == 429
    assert login(client).headers["Retry-After"] == "900"
    with TestClient(client.app) as outro:
        assert login(outro).status_code == 429

    with Session(bind=conn, join_transaction_mode="create_savepoint") as db, db.begin():
        for tentativa in db.scalars(select(TentativaAcesso)):
            tentativa.ocorrido_em = datetime.now(UTC) - timedelta(minutes=16)
    assert login(client).status_code == 200


def test_expiracao_rotacao_da_senha_e_perfil_inativo(cliente):
    client, conn, config = cliente
    assert login(client).status_code == 200
    with Session(bind=conn, join_transaction_mode="create_savepoint") as db, db.begin():
        sessao = db.scalars(select(Sessao)).one()
        sessao.expira_em = datetime.now(UTC) - timedelta(seconds=1)
    assert client.get(SESSAO).status_code == 401
    assert login(client).status_code == 200
    perfil = client.get("/api/v1/acesso/perfis").json()[0]
    assert client.put(PERFIL, json={"perfil_id": str(uuid4())}, headers=ORIGEM).status_code == 404
    assert client.put(PERFIL, json={"perfil_id": perfil["id"]}, headers=ORIGEM).status_code == 200
    with Session(bind=conn, join_transaction_mode="create_savepoint") as db, db.begin():
        db.get(Perfil, UUID(perfil["id"])).ativo = False
    assert client.get("/api/teste-protegido").status_code == 403
    assert client.get(SESSAO).json()["perfil"] is None
    assert client.put(PERFIL, json={"perfil_id": perfil["id"]}, headers=ORIGEM).status_code == 404
    config.access_password_hash = SecretStr("credencial-alterada")
    assert client.get(SESSAO).status_code == 401


def test_acesso_desabilitado_sem_configuracao():
    config = Settings(_env_file=None, database_url=None, access_password_hash=None)
    with TestClient(create_app(config)) as client:
        assert client.get(SESSAO).status_code == 503


def test_cookie_seguro_e_sessoes_independentes(cliente):
    client, _, config = cliente
    config.auth_cookie_secure = True
    assert "Secure" in login(client).headers["set-cookie"]
    assert client.get(SESSAO).status_code == 401  # Cookie Secure não viaja em HTTP.
    config.auth_cookie_secure = False
    assert login(client).status_code == 200
    perfil = client.get("/api/v1/acesso/perfis").json()[0]
    assert client.put(PERFIL, json={"perfil_id": perfil["id"]}, headers=ORIGEM).status_code == 200
    with TestClient(client.app) as outro:
        assert login(outro).status_code == 200
        assert outro.get(SESSAO).json()["perfil"] is None
    assert client.get(SESSAO).json()["perfil"] == perfil


def test_sem_senha_configurada_nao_autoriza_mesmo_com_banco(cliente):
    client, _, config = cliente
    config.access_password_hash = None
    assert login(client).status_code == 503
    assert client.get(SESSAO).status_code == 401
