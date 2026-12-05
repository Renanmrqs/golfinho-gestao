import base64
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr, ValidationError

from app.acesso import perfil_autorizado
from app.config import Settings
from app.main import create_app
from app.models import Perfil
from app.schemas.fechamentos import CriarFechamento, EditarFechamento
from app.services import leitor_foto

ORIGEM = {"Origin": "http://localhost:5173", "X-Golfinho-Request": "1"}
IMAGEM_VALIDA = base64.b64encode(b"\xff\xd8\xff\xe0" + b"0" * 32).decode("ascii")


def _app_com_perfil_autorizado(gemini_key: str | None = "chave-ficticia-teste"):
    config = Settings(
        _env_file=None,
        database_url=None,
        access_password_hash=SecretStr("scrypt-v1$a$b"),
        gemini_api_key=SecretStr(gemini_key) if gemini_key else None,
    )
    app = create_app(config)
    app.dependency_overrides[perfil_autorizado] = lambda: Perfil(
        id=uuid4(), nome="Elian", ativo=True
    )
    return app


def test_fechamento_apenas_total_rejeita_parcelas_separadas():
    valido = CriarFechamento(
        data="2026-11-27",
        dinheiro_centavos=250000,
        pix_centavos=0,
        cartao_centavos=0,
        apenas_total=True,
    )
    assert valido.apenas_total is True

    edicao_com_data = EditarFechamento(
        data="2026-11-26",
        dinheiro_centavos=250000,
        pix_centavos=0,
        cartao_centavos=0,
        apenas_total=True,
        versao=1,
    )
    assert str(edicao_com_data.data) == "2026-11-26"

    conversao_para_detalhado = EditarFechamento(
        data="2026-11-26",
        dinheiro_centavos=0,
        pix_centavos=150000,
        cartao_centavos=100000,
        apenas_total=False,
        versao=2,
    )
    assert conversao_para_detalhado.apenas_total is False
    assert conversao_para_detalhado.pix_centavos == 150000

    with pytest.raises(ValidationError):
        CriarFechamento(
            data="2026-11-27",
            dinheiro_centavos=100000,
            pix_centavos=50000,
            cartao_centavos=0,
            apenas_total=True,
        )


def test_leitor_foto_sem_chave_retorna_503_amigavel():
    app = _app_com_perfil_autorizado(gemini_key=None)
    with TestClient(app) as client:
        resp = client.post(
            "/api/v1/ia/ler-foto",
            json={"tipo": "despesas", "mime_type": "image/jpeg", "imagem_base64": IMAGEM_VALIDA},
            headers=ORIGEM,
        )
        assert resp.status_code == 503
        assert "GEMINI_API_KEY" in resp.json()["detail"]


def test_leitor_foto_interpreta_despesas_e_fechamentos_do_caderno(monkeypatch):
    app = _app_com_perfil_autorizado()

    monkeypatch.setattr(
        leitor_foto,
        "chamar_gemini_json",
        lambda **kwargs: {
            "itens": [
                {"data": "2026-11-27", "descricao": "  Gelo escama  ", "valor_centavos": 12000},
                {"data": "invalida", "descricao": "", "valor_centavos": 5000},
                {"data": "2026-11-28", "descricao": "Sacolas", "valor_centavos": -10},
            ]
        },
    )
    with TestClient(app) as client:
        resp_desp = client.post(
            "/api/v1/ia/ler-foto",
            json={"tipo": "despesas", "mime_type": "image/jpeg", "imagem_base64": IMAGEM_VALIDA},
            headers=ORIGEM,
        )
        assert resp_desp.status_code == 200
        dados = resp_desp.json()
        assert len(dados["despesas"]) == 1
        assert dados["despesas"][0] == {
            "data": "2026-11-27",
            "descricao": "Gelo escama",
            "valor_centavos": 12000,
        }

    monkeypatch.setattr(
        leitor_foto,
        "chamar_gemini_json",
        lambda **kwargs: {
            "itens": [
                {
                    "data": "2026-11-26",
                    "apenas_total": True,
                    "total_centavos": 284000,
                    "dinheiro_centavos": 0,
                    "pix_centavos": 0,
                    "cartao_centavos": 0,
                },
                {
                    "data": "2026-11-27",
                    "apenas_total": False,
                    "total_centavos": 150000,
                    "dinheiro_centavos": 30000,
                    "pix_centavos": 70000,
                    "cartao_centavos": 50000,
                },
                {
                    "data": "2026-11-28",
                    "apenas_total": True,
                    "total_centavos": 120000,
                    "dinheiro_centavos": 0,
                    "pix_centavos": 70000,
                    "cartao_centavos": 50000,
                },
            ]
        },
    )
    with TestClient(app) as client:
        resp_fech = client.post(
            "/api/v1/ia/ler-foto",
            json={"tipo": "fechamentos", "mime_type": "image/jpeg", "imagem_base64": IMAGEM_VALIDA},
            headers=ORIGEM,
        )
        assert resp_fech.status_code == 200
        lista = resp_fech.json()["fechamentos"]
        assert len(lista) == 3
        assert lista[0]["apenas_total"] is True
        assert lista[0]["dinheiro_centavos"] == 284000
        assert lista[0]["pix_centavos"] == 0
        assert lista[0]["total_centavos"] == 284000
        assert lista[1]["apenas_total"] is False
        assert lista[1]["total_centavos"] == 150000
        assert lista[2]["apenas_total"] is False
        assert lista[2]["dinheiro_centavos"] == 0
        assert lista[2]["pix_centavos"] == 70000
        assert lista[2]["cartao_centavos"] == 50000
        assert lista[2]["total_centavos"] == 120000


def test_leitor_foto_repassa_mes_referencia_e_contexto_no_prompt(monkeypatch):
    app = _app_com_perfil_autorizado()
    capturado: dict[str, str] = {}

    def fake_gemini(**kwargs):
        capturado["prompt"] = kwargs["prompt"]
        return {
            "itens": [
                {"data": "invalida", "descricao": "Gelo do mês", "valor_centavos": 45000},
            ]
        }

    monkeypatch.setattr(leitor_foto, "chamar_gemini_json", fake_gemini)
    with TestClient(app) as client:
        resp = client.post(
            "/api/v1/ia/ler-foto",
            json={
                "tipo": "despesas",
                "mime_type": "image/jpeg",
                "imagem_base64": IMAGEM_VALIDA,
                "mes_referencia": "2025-12",
                "contexto": "Tudo de dezembro de 2025",
            },
            headers=ORIGEM,
        )
        assert resp.status_code == 200
        assert "2025-12" in capturado["prompt"]
        assert "Tudo de dezembro de 2025" in capturado["prompt"]
        assert resp.json()["despesas"][0]["data"] == "2025-12-01"


def test_despesa_apenas_mes_normaliza_para_dia_primeiro():
    from app.schemas.despesas import CriarDespesa

    mensal = CriarDespesa(
        data="2025-12-18",
        apenas_mes=True,
        descricao="Energia elétrica",
        valor_centavos=85000,
    )
    assert mensal.apenas_mes is True
    assert str(mensal.data) == "2025-12-01"

    diaria = CriarDespesa(
        data="2025-12-18",
        apenas_mes=False,
        descricao="Gelo avulso",
        valor_centavos=12000,
    )
    assert diaria.apenas_mes is False
    assert str(diaria.data) == "2025-12-18"


def test_fechamento_observacao_limpa_espacos_e_aceita_nulo():
    com_nota = CriarFechamento(
        data="2026-12-05",
        dinheiro_centavos=100000,
        pix_centavos=0,
        cartao_centavos=0,
        apenas_total=True,
        observacao="  Chuva forte  ",
    )
    assert com_nota.observacao == "Chuva forte"

    vazio = CriarFechamento(
        data="2026-12-05",
        dinheiro_centavos=100000,
        pix_centavos=0,
        cartao_centavos=0,
        apenas_total=True,
        observacao="   ",
    )
    assert vazio.observacao is None


def test_analise_temporada_ia_retorna_tres_campos(monkeypatch):
    from app.services import analise_temporada

    app = _app_com_perfil_autorizado()
    monkeypatch.setattr(
        analise_temporada,
        "chamar_gemini_texto_json",
        lambda **kwargs: {
            "tendencia": "Vendas 14% acima de 2025 no mesmo período.",
            "atencao": "Dia 02/12 teve chuva anotada e caiu 6%.",
            "proximo_passo": "Reforçar estoque para o próximo fim de semana.",
        },
    )
    with TestClient(app) as client:
        resp = client.post(
            "/api/v1/ia/analisar-temporada",
            json={
                "titulo": "Dezembro 2026 vs 2025",
                "subtitulo": "01 a 05/12",
                "total_atual_centavos": 1842000,
                "dias_atual": 5,
                "total_anterior_justo_centavos": 1613000,
                "meta_anterior_fechado_centavos": 9240000,
                "variacao_justa_pct": 14.2,
                "projecao_centavos": 10315000,
                "notas_dias": [
                    {"data": "2026-12-02", "total_centavos": 269000, "observacao": "Chuva forte"}
                ],
                "contexto_geral": "Verão chuvoso",
            },
            headers=ORIGEM,
        )
        assert resp.status_code == 200
        dados = resp.json()
        assert "14%" in dados["tendencia"]
        assert "chuva" in dados["atencao"].lower()
        assert dados["proximo_passo"]
