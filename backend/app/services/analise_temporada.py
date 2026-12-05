import json
import urllib.error
import urllib.request

from app.config import Settings
from app.schemas.analise_temporada import PedidoAnaliseTemporada, RespostaAnaliseTemporada
from app.services.leitor_foto import LeituraFotoIndisponivel


def _reais(centavos: int | None) -> str:
    if centavos is None:
        return "não disponível"
    return f"R$ {centavos / 100:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def _montar_prompt_temporada(pedido: PedidoAnaliseTemporada) -> str:
    notas_texto = "; ".join(
        f"{n.data} ({_reais(n.total_centavos)}): {n.observacao.strip()}"
        for n in pedido.notas_dias[:25]
    )
    contexto = (pedido.contexto_geral or "").replace("\x00", " ").strip()[:240]
    variacao = (
        f"{pedido.variacao_justa_pct:+.1f}%"
        if pedido.variacao_justa_pct is not None
        else "sem base anterior"
    )
    return (
        "Você é um consultor financeiro objetivo e acessível para os sócios de uma peixaria "
        "familiar no litoral (Peixaria Golfinho). Escreva em português do Brasil claro, direto "
        "e respeitoso, sem jargões complicados de finanças.\n"
        f"Recorte analisado: {pedido.titulo} ({pedido.subtitulo}).\n"
        f"- Faturamento acumulado atual: {_reais(pedido.total_atual_centavos)} "
        f"em {pedido.dias_atual} dias abertos.\n"
        f"- Mesmo trecho do ano anterior: {_reais(pedido.total_anterior_justo_centavos)} "
        f"(variação justa: {variacao}).\n"
        "- Total fechado do ano anterior (meta): "
        f"{_reais(pedido.meta_anterior_fechado_centavos)}.\n"
        f"- Projeção simples de ritmo: {_reais(pedido.projecao_centavos)}.\n"
        f"- Média em fins de semana (Sáb/Dom): {_reais(pedido.media_fds_atual_centavos)} "
        f"vs {_reais(pedido.media_fds_anterior_centavos)} no ano anterior.\n"
        f"- Média em dias úteis (Seg-Sex): {_reais(pedido.media_uteis_atual_centavos)} "
        f"vs {_reais(pedido.media_uteis_anterior_centavos)} no ano anterior.\n"
        + (f"- Anotações de clima/atipicidades nos dias: {notas_texto}.\n" if notas_texto else "")
        + (f'- Contexto geral informado pelo gestor: "{contexto}".\n' if contexto else "")
        + "Responda SOMENTE em JSON com 3 campos curtos (máximo 2 frases cada): "
        "'tendencia' (leitura geral considerando ritmo e fins de semana), "
        "'atencao' (ponto de atenção considerando clima, chuva ou diferenças de calendário), "
        "'proximo_passo' (sugestão prática para os próximos dias). Não invente números."
    )


def chamar_gemini_texto_json(api_key: str, modelo: str, prompt: str, schema: dict) -> dict:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent"
    corpo = json.dumps(
        {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.25,
                "responseMimeType": "application/json",
                "responseSchema": schema,
            },
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=corpo,
        method="POST",
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
    )
    try:
        with urllib.request.urlopen(req, timeout=25) as resposta:
            envelope = json.loads(resposta.read().decode("utf-8"))
    except urllib.error.HTTPError as erro:
        if erro.code in (400, 401, 403):
            raise LeituraFotoIndisponivel(
                503,
                "Não foi possível autenticar na API do Gemini. Confira GEMINI_API_KEY no servidor.",
            ) from erro
        if erro.code == 429:
            raise LeituraFotoIndisponivel(
                429,
                "Limite gratuito momentâneo da IA atingido. Aguarde alguns segundos.",
            ) from erro
        raise LeituraFotoIndisponivel(
            503, "Serviço de análise por IA temporariamente indisponível."
        ) from erro
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as erro:
        raise LeituraFotoIndisponivel(
            503, "Falha de conexão ao gerar a análise. Tente novamente."
        ) from erro

    try:
        texto = envelope["candidates"][0]["content"]["parts"][0]["text"]
        dados = json.loads(texto)
    except (KeyError, IndexError, TypeError, json.JSONDecodeError) as erro:
        raise LeituraFotoIndisponivel(
            422, "Não foi possível gerar a leitura agora. Tente novamente."
        ) from erro

    if not isinstance(dados, dict):
        raise LeituraFotoIndisponivel(422, "Resposta inesperada da análise por IA.")
    return dados


def analisar_temporada_ia(
    pedido: PedidoAnaliseTemporada, config: Settings
) -> RespostaAnaliseTemporada:
    if not config.gemini_api_key:
        raise LeituraFotoIndisponivel(
            503,
            "Análise com IA ainda não configurada. Adicione GEMINI_API_KEY nas variáveis.",
        )

    schema = {
        "type": "OBJECT",
        "properties": {
            "tendencia": {"type": "STRING"},
            "atencao": {"type": "STRING"},
            "proximo_passo": {"type": "STRING"},
        },
        "required": ["tendencia", "atencao", "proximo_passo"],
    }
    prompt = _montar_prompt_temporada(pedido)
    bruto = chamar_gemini_texto_json(
        api_key=config.gemini_api_key.get_secret_value(),
        modelo=config.gemini_model,
        prompt=prompt,
        schema=schema,
    )
    tendencia = str(bruto.get("tendencia") or "").strip()[:500]
    atencao = str(bruto.get("atencao") or "").strip()[:500]
    proximo_passo = str(bruto.get("proximo_passo") or "").strip()[:500]
    if not tendencia or not atencao or not proximo_passo:
        raise LeituraFotoIndisponivel(422, "A IA retornou uma análise incompleta. Tente novamente.")
    return RespostaAnaliseTemporada(
        tendencia=tendencia,
        atencao=atencao,
        proximo_passo=proximo_passo,
    )
