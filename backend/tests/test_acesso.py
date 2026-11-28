from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.acesso import perfil_autorizado
from app.bootstrap_perfis import cadastrar_perfis
from app.config import Settings
from app.database import get_session
from app.main import create_app
from app.models import EventoDespesa, EventoFechamento, Perfil, Sessao, TentativaAcesso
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


def test_despesas_por_periodo_com_versao_e_historico_atomico(cliente):
    client, conn, _ = cliente
    caminho = "/api/v1/despesas"
    dados = {"data": "2026-11-26", "descricao": "  Despesa fictícia  ", "valor_centavos": 300}
    assert client.get(caminho).status_code == 401
    assert login(client).status_code == 200
    assert client.get(caminho).status_code == 403
    perfis = client.get("/api/v1/acesso/perfis").json()
    assert (
        client.put(PERFIL, json={"perfil_id": perfis[0]["id"]}, headers=ORIGEM).status_code == 200
    )
    assert client.post(caminho, json=dados).status_code == 403
    for invalidos in (
        {**dados, "descricao": "  "},
        {**dados, "descricao": "a" * 161},
        {**dados, "valor_centavos": -1},
        {**dados, "valor_centavos": 9_007_199_254_740_992},
        {**dados, "valor_centavos": True},
        {**dados, "data": "2026-02-30"},
    ):
        assert client.post(caminho, json=invalidos, headers=ORIGEM).status_code == 422

    resposta = client.post(caminho, json=dados, headers=ORIGEM)
    assert resposta.status_code == 201
    criada = resposta.json()
    assert criada["descricao"] == "Despesa fictícia"
    assert criada["criado_por_id"] == perfis[0]["id"]
    assert client.post(caminho, json=dados, headers=ORIGEM).status_code == 201
    assert (
        len(client.get(caminho, params={"inicio": dados["data"], "fim": dados["data"]}).json()) == 2
    )
    assert (
        client.get(caminho, params={"inicio": "2026-11-27", "fim": dados["data"]}).status_code
        == 422
    )

    assert (
        client.put(PERFIL, json={"perfil_id": perfis[1]["id"]}, headers=ORIGEM).status_code == 200
    )
    registro = f"{caminho}/{criada['id']}"
    edicao = {**dados, "data": "2026-11-27", "valor_centavos": 0, "versao": criada["versao"]}
    conn.execute(text("ALTER TABLE eventos_despesa ADD CHECK (acao <> 'editar')"))
    assert client.put(registro, json=edicao, headers=ORIGEM).status_code == 503
    assert criada in client.get(caminho).json()
    conn.execute(text("ALTER TABLE eventos_despesa DROP CONSTRAINT eventos_despesa_acao_check"))

    resposta = client.put(registro, json=edicao, headers=ORIGEM)
    assert resposta.status_code == 200
    editada = resposta.json()
    assert editada["atualizado_por_id"] == perfis[1]["id"]
    assert editada["criado_por_id"] == perfis[0]["id"]
    assert editada["valor_centavos"] == 0
    assert client.get(caminho, params={"inicio": edicao["data"]}).json() == [editada]
    assert client.put(registro, json=edicao, headers=ORIGEM).status_code == 409
    assert (
        client.delete(registro, params={"versao": criada["versao"]}, headers=ORIGEM).status_code
        == 409
    )
    assert (
        client.delete(registro, params={"versao": editada["versao"]}, headers=ORIGEM).status_code
        == 204
    )
    assert client.get(caminho, params={"inicio": edicao["data"]}).json() == []
    assert client.put(registro, json=edicao, headers=ORIGEM).status_code == 404

    eventos = conn.execute(
        select(EventoDespesa.acao, EventoDespesa.antes, EventoDespesa.depois).where(
            EventoDespesa.despesa_id == UUID(criada["id"])
        )
    ).all()
    assert len(eventos) == 3
    por_acao = {acao: (antes, depois) for acao, antes, depois in eventos}
    assert por_acao["criar"][0] is None
    assert por_acao["editar"][0] == por_acao["criar"][1]
    assert por_acao["excluir"][0] == por_acao["editar"][1]
    assert por_acao["excluir"][1]["excluido_por_id"] == perfis[1]["id"]


def test_fechamentos_exigem_perfil_e_registram_historico(cliente):
    client, conn, _ = cliente
    caminho = "/api/v1/fechamentos"
    valores = {"dinheiro_centavos": 100, "pix_centavos": 200, "cartao_centavos": 300}
    dados = {"data": "2026-11-26", **valores}
    assert client.get(caminho).status_code == 401
    assert login(client).status_code == 200
    assert client.get(caminho).status_code == 403
    perfil = client.get("/api/v1/acesso/perfis").json()[0]
    assert client.put(PERFIL, json={"perfil_id": perfil["id"]}, headers=ORIGEM).status_code == 200
    assert client.post(caminho, json=dados).status_code == 403
    for invalidos in (
        {**dados, "dinheiro_centavos": -1},
        {**dados, "pix_centavos": 1.5},
        {**dados, "cartao_centavos": 9_007_199_254_740_991},
        {**dados, "data": "2026-02-30"},
        {**dados, "data": "2026-11-26T00:00:00"},
    ):
        assert client.post(caminho, json=invalidos, headers=ORIGEM).status_code == 422

    resposta = client.post(caminho, json=dados, headers=ORIGEM)
    assert resposta.status_code == 201
    criado = resposta.json()
    assert criado["total_centavos"] == 600
    assert criado["criado_por_id"] == perfil["id"]
    assert client.post(caminho, json=dados, headers=ORIGEM).status_code == 409
    lista = client.get(caminho, params={"inicio": dados["data"], "fim": dados["data"]})
    assert lista.json() == [criado]
    assert lista.headers["cache-control"] == "no-store"
    assert client.get(caminho, params={"fim": "2026-11-25"}).json() == []

    registro = f"{caminho}/{criado['id']}"
    edicao = {**valores, "pix_centavos": 400, "versao": criado["versao"]}
    resposta = client.put(registro, json=edicao, headers=ORIGEM)
    assert resposta.status_code == 200
    editado = resposta.json()
    assert editado["total_centavos"] == 800
    assert client.put(registro, json=edicao, headers=ORIGEM).status_code == 409
    assert (
        client.delete(registro, params={"versao": criado["versao"]}, headers=ORIGEM).status_code
        == 409
    )
    assert (
        client.delete(registro, params={"versao": editado["versao"]}, headers=ORIGEM).status_code
        == 204
    )
    assert client.get(caminho).json() == []
    assert client.put(registro, json=edicao, headers=ORIGEM).status_code == 404

    eventos = conn.execute(
        select(EventoFechamento.acao, EventoFechamento.antes, EventoFechamento.depois)
    ).all()
    por_acao = {acao: (antes, depois) for acao, antes, depois in eventos}
    assert len(eventos) == 3
    assert por_acao["criar"][0] is None
    assert por_acao["editar"][0] == por_acao["criar"][1]
    assert por_acao["excluir"][0] == por_acao["editar"][1]
    assert por_acao["excluir"][1]["excluido_por_id"] == perfil["id"]
    assert client.post(caminho, json=dados, headers=ORIGEM).status_code == 201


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
    for _ in range(9):
        assert client.post(ENTRAR, json={"senha": "errada"}, headers=ORIGEM).status_code == 401
    # Acertar limpa as tentativas anteriores antes de atingir o limite.
    assert login(client).status_code == 200
    for _ in range(10):
        assert client.post(ENTRAR, json={"senha": "errada"}, headers=ORIGEM).status_code == 401
    assert login(client).status_code == 429
    assert login(client).headers["Retry-After"] == "60"
    with TestClient(client.app) as outro:
        assert login(outro).status_code == 429

    with Session(bind=conn, join_transaction_mode="create_savepoint") as db, db.begin():
        for tentativa in db.scalars(select(TentativaAcesso)):
            tentativa.ocorrido_em = datetime.now(UTC) - timedelta(seconds=61)
    assert login(client).status_code == 200


def test_renovacao_automatica_da_sessao_em_uso(cliente):
    client, conn, config = cliente
    assert login(client).status_code == 200
    quase_vencendo = datetime.now(UTC) + timedelta(days=10)
    with Session(bind=conn, join_transaction_mode="create_savepoint") as db, db.begin():
        sessao = db.scalars(select(Sessao)).one()
        sessao.expira_em = quase_vencendo
    resposta = client.get(SESSAO)
    assert resposta.status_code == 200
    assert "golfinho_sessao=" in resposta.headers["set-cookie"]
    renovado = datetime.fromisoformat(resposta.json()["expira_em"])
    assert renovado > datetime.now(UTC) + timedelta(days=config.auth_session_days - 1)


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
