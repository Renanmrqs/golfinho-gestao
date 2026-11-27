from datetime import UTC, date, datetime
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import insert, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.bootstrap_perfis import cadastrar_perfis
from app.config import Settings
from app.database import get_session
from app.main import create_app
from app.models import ContaPagar, EventoContaPagar, Perfil
from app.senhas import gerar_hash

SENHA = "somente-teste-ficticio"
ORIGEM = {"Origin": "http://localhost:5173", "X-Golfinho-Request": "1"}
CAMINHO = "/api/v1/contas-pagar"
DESPESAS = "/api/v1/despesas"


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
    with TestClient(app) as client:
        yield client, conn


def autenticar_perfil(client, indice=0):
    assert (
        client.post("/api/v1/acesso/entrar", json={"senha": SENHA}, headers=ORIGEM).status_code
        == 200
    )
    perfis = client.get("/api/v1/acesso/perfis").json()
    assert (
        client.put(
            "/api/v1/acesso/perfil",
            json={"perfil_id": perfis[indice]["id"]},
            headers=ORIGEM,
        ).status_code
        == 200
    )
    return perfis


def test_contas_validacao_situacoes_baixa_reversao_e_projecao_em_despesas(cliente, monkeypatch):
    client, conn = cliente
    monkeypatch.setattr("app.routes.contas_pagar.hoje_brasil", lambda: date(2026, 11, 20))
    monkeypatch.setattr("app.schemas.contas_pagar.hoje_brasil", lambda: date(2026, 11, 20))

    dados = {
        "descricao": "  Fornecedor de gelo fictício  ",
        "vencimento": "2026-11-19",
        "valor_centavos": 15000,
    }
    assert client.get(CAMINHO).status_code == 401
    perfis = autenticar_perfil(client, 0)
    assert client.post(CAMINHO, json=dados).status_code == 403

    for invalidos in (
        {**dados, "descricao": "   "},
        {**dados, "descricao": "x" * 161},
        {**dados, "valor_centavos": -1},
        {**dados, "valor_centavos": True},
        {**dados, "vencimento": "2026-02-30"},
    ):
        assert client.post(CAMINHO, json=invalidos, headers=ORIGEM).status_code == 422

    # Cria conta vencida (2026-11-19 < 2026-11-20) e conta pendente (2026-11-20 == hoje).
    resp_vencida = client.post(CAMINHO, json=dados, headers=ORIGEM)
    assert resp_vencida.status_code == 201
    vencida = resp_vencida.json()
    assert vencida["descricao"] == "Fornecedor de gelo fictício"
    assert vencida["situacao"] == "vencida"
    assert vencida["pago_em_data"] is None

    resp_hoje = client.post(
        CAMINHO,
        json={"descricao": "Energia fictícia", "vencimento": "2026-11-20", "valor_centavos": 8000},
        headers=ORIGEM,
    )
    assert resp_hoje.status_code == 201
    pendente = resp_hoje.json()
    assert pendente["situacao"] == "pendente"

    # Filtros por período e situação; busca direta por ID fora do filtro.
    assert (
        client.get(CAMINHO, params={"inicio": "2026-11-21", "fim": "2026-11-20"}).status_code == 422
    )
    assert [c["id"] for c in client.get(CAMINHO).json()] == [vencida["id"], pendente["id"]]
    assert [c["id"] for c in client.get(CAMINHO, params={"situacao": "vencida"}).json()] == [
        vencida["id"]
    ]
    assert [c["id"] for c in client.get(CAMINHO, params={"situacao": "pendente"}).json()] == [
        pendente["id"]
    ]
    assert client.get(f"{CAMINHO}/{vencida['id']}").json() == vencida
    assert client.get(f"{CAMINHO}/{uuid4()}").status_code == 404

    # Contas em aberto não entram nas despesas.
    despesa_manual = client.post(
        DESPESAS,
        json={"data": "2026-11-20", "descricao": "Embalagens fictícias", "valor_centavos": 2500},
        headers=ORIGEM,
    ).json()
    assert client.get(DESPESAS).json() == [despesa_manual]

    # Edita conta em aberto com outro perfil e verifica atomicidade com evento.
    assert (
        client.put(
            "/api/v1/acesso/perfil", json={"perfil_id": perfis[1]["id"]}, headers=ORIGEM
        ).status_code
        == 200
    )
    rota_conta = f"{CAMINHO}/{vencida['id']}"
    edicao = {
        "descricao": "Fornecedor de gelo ajustado",
        "vencimento": "2026-11-25",
        "valor_centavos": 17500,
        "versao": vencida["versao"],
    }
    conn.execute(text("ALTER TABLE eventos_conta_pagar ADD CHECK (acao <> 'editar')"))
    assert client.put(rota_conta, json=edicao, headers=ORIGEM).status_code == 503
    assert client.get(rota_conta).json() == vencida
    conn.execute(
        text("ALTER TABLE eventos_conta_pagar DROP CONSTRAINT eventos_conta_pagar_acao_check")
    )

    resp_editada = client.put(rota_conta, json=edicao, headers=ORIGEM)
    assert resp_editada.status_code == 200
    editada = resp_editada.json()
    assert editada["situacao"] == "pendente"
    assert editada["valor_centavos"] == 17500
    assert editada["atualizado_por_id"] == perfis[1]["id"]
    assert client.put(rota_conta, json=edicao, headers=ORIGEM).status_code == 409

    # Data futura de pagamento é rejeitada; pagamento válido projeta despesa sem duplicar escrita.
    rota_pagamento = f"{rota_conta}/pagamento"
    assert (
        client.post(
            rota_pagamento,
            json={"data": "2026-11-21", "versao": editada["versao"]},
            headers=ORIGEM,
        ).status_code
        == 422
    )
    assert (
        client.delete(
            rota_pagamento, params={"versao": editada["versao"]}, headers=ORIGEM
        ).status_code
        == 409
    )

    resp_paga = client.post(
        rota_pagamento,
        json={"data": "2026-11-20", "versao": editada["versao"]},
        headers=ORIGEM,
    )
    assert resp_paga.status_code == 200
    paga = resp_paga.json()
    assert paga["situacao"] == "paga"
    assert paga["pago_em_data"] == "2026-11-20"
    assert paga["pago_por_id"] == perfis[1]["id"]
    assert [c["id"] for c in client.get(CAMINHO, params={"situacao": "paga"}).json()] == [
        paga["id"]
    ]

    # Conta paga não pode ser paga novamente, editada ou excluída diretamente, nem via /despesas.
    assert (
        client.post(
            rota_pagamento,
            json={"data": "2026-11-20", "versao": paga["versao"]},
            headers=ORIGEM,
        ).status_code
        == 409
    )
    assert (
        client.put(
            rota_conta,
            json={**edicao, "versao": paga["versao"]},
            headers=ORIGEM,
        ).status_code
        == 409
    )
    assert (
        client.delete(rota_conta, params={"versao": paga["versao"]}, headers=ORIGEM).status_code
        == 409
    )
    assert (
        client.delete(
            f"{DESPESAS}/{paga['id']}", params={"versao": paga["versao"]}, headers=ORIGEM
        ).status_code
        == 409
    )

    # GET /despesas projeta a conta paga uma única vez pela data paga, com origem_conta_id.
    lista_despesas = client.get(
        DESPESAS, params={"inicio": "2026-11-20", "fim": "2026-11-20"}
    ).json()
    assert len(lista_despesas) == 2
    vinculadas = [d for d in lista_despesas if d["origem_conta_id"] == paga["id"]]
    assert len(vinculadas) == 1
    assert vinculadas[0]["valor_centavos"] == 17500
    assert vinculadas[0]["data"] == "2026-11-20"

    # Desfazer pagamento remove a projeção em despesas preservando a despesa manual.
    assert (
        client.delete(
            rota_pagamento, params={"versao": editada["versao"]}, headers=ORIGEM
        ).status_code
        == 409
    )
    resp_reaberta = client.delete(rota_pagamento, params={"versao": paga["versao"]}, headers=ORIGEM)
    assert resp_reaberta.status_code == 200
    reaberta = resp_reaberta.json()
    assert reaberta["situacao"] == "pendente"
    assert reaberta["pago_em_data"] is None
    assert client.get(DESPESAS).json() == [despesa_manual]

    # Agora em aberto, permite exclusão lógica e preserva trilha completa de auditoria.
    assert (
        client.delete(rota_conta, params={"versao": reaberta["versao"]}, headers=ORIGEM).status_code
        == 204
    )
    assert client.get(rota_conta).status_code == 404
    assert [c["id"] for c in client.get(CAMINHO).json()] == [pendente["id"]]

    eventos = sorted(
        conn.execute(
            select(EventoContaPagar.acao, EventoContaPagar.antes, EventoContaPagar.depois).where(
                EventoContaPagar.conta_id == UUID(vencida["id"])
            )
        ).all(),
        key=lambda item: item[2]["versao"],
    )
    assert [acao for acao, _, _ in eventos] == [
        "criar",
        "editar",
        "pagar",
        "desfazer_pagamento",
        "excluir",
    ]
    assert [depois["versao"] for _, _, depois in eventos] == [1, 2, 3, 4, 5]
    assert eventos[0][1] is None
    for idx in range(1, len(eventos)):
        assert eventos[idx][1] == eventos[idx - 1][2]
    assert eventos[-1][2]["excluido_por_id"] == perfis[1]["id"]


def test_restricoes_postgresql_de_contas_pagar(connection):
    conn, _ = connection
    perfil_id = uuid4()
    conn.execute(insert(Perfil).values(id=perfil_id, nome="Perfil fictício conta"))
    base = {
        "descricao": "Boleto fictício",
        "vencimento": date(2026, 11, 30),
        "valor_centavos": 5000,
        "criado_por_id": perfil_id,
        "atualizado_por_id": perfil_id,
    }
    agora = datetime.now(UTC)
    casos = [
        ({"valor_centavos": -1}, "ck_contas_pagar_valor_seguro"),
        ({"descricao": "   "}, "ck_contas_pagar_descricao_preenchida"),
        ({"pago_em_data": date(2026, 11, 20)}, "ck_contas_pagar_pagamento_completo"),
        (
            {
                "pago_em_data": date(2026, 11, 20),
                "pago_por_id": perfil_id,
                "pago_registrado_em": agora,
                "excluido_em": agora,
                "excluido_por_id": perfil_id,
            },
            "ck_contas_pagar_exclusao_exige_conta_aberta",
        ),
    ]
    for alteracao, restricao in casos:
        with pytest.raises(IntegrityError) as erro, conn.begin_nested():
            conn.execute(insert(ContaPagar).values(id=uuid4(), **(base | alteracao)))
        assert erro.value.orig.diag.constraint_name == restricao
