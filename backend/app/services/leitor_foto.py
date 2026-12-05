import base64
import json
import urllib.error
import urllib.request
from datetime import date

from app.config import Settings
from app.schemas.financeiro import MAX_CENTAVOS, hoje_brasil
from app.schemas.leitor_foto import (
    PedidoLeituraFoto,
    RespostaLeituraFoto,
    SugestaoDespesaFoto,
    SugestaoFechamentoFoto,
)

MAX_BYTES_IMAGEM = 3_200_000


class LeituraFotoIndisponivel(Exception):
    def __init__(self, status: int, mensagem: str) -> None:
        super().__init__(mensagem)
        self.status = status
        self.mensagem = mensagem


def _validar_base64(texto: str) -> str:
    limpo = texto.strip()
    try:
        bruto = base64.b64decode(limpo, validate=True)
    except ValueError as erro:
        raise LeituraFotoIndisponivel(422, "A imagem enviada é inválida.") from erro
    if len(bruto) < 16 or len(bruto) > MAX_BYTES_IMAGEM:
        raise LeituraFotoIndisponivel(
            422, "Envie uma imagem menor (até cerca de 3 MB após compressão)."
        )
    return base64.b64encode(bruto).decode("ascii")


def _limpar_contexto(texto: str | None) -> str:
    if not texto:
        return ""
    return " ".join(ch for ch in texto.replace("\x00", " ").split()).strip()[:240]


def _data_referencia_mes(mes_referencia: str | None) -> date | None:
    if not mes_referencia:
        return None
    ano_str, mes_str = mes_referencia.split("-")
    return date(int(ano_str), int(mes_str), 1)


def _bloco_contexto_usuario(mes_referencia: str | None, contexto: str | None) -> str:
    trechos: list[str] = []
    if mes_referencia:
        ano_str, mes_str = mes_referencia.split("-")
        trechos.append(
            f"Mês/ano de referência informado pelo usuário: {mes_referencia} "
            f"(ano {ano_str}, mês {mes_str}). Quando a anotação tiver apenas o dia ou "
            f"dia/mês sem ano, use o ano {ano_str} (e o mês {mes_str} se o mês não aparecer)."
        )
    contexto_limpo = _limpar_contexto(contexto)
    if contexto_limpo:
        trechos.append(f'Observação adicional do usuário sobre esta foto: "{contexto_limpo}".')
    if not trechos:
        return ""
    return " " + " ".join(trechos)


def _instrucao_e_schema(
    tipo: str,
    hoje: date,
    mes_referencia: str | None = None,
    contexto: str | None = None,
) -> tuple[str, dict]:
    hoje_iso = hoje.isoformat()
    data_padrao = _data_referencia_mes(mes_referencia) or hoje
    data_padrao_iso = data_padrao.isoformat()
    extra = _bloco_contexto_usuario(mes_referencia, contexto)
    if tipo == "despesas":
        prompt = (
            f"Hoje no Brasil é {hoje_iso} (ano {hoje.year}, mês {hoje.month:02d}). "
            "Analise esta foto de anotações de caderno, recibo, nota ou comprovante de despesas "
            "da Peixaria Golfinho. Extraia cada gasto identificado. "
            "Regras: "
            "1) data no formato AAAA-MM-DD (se faltar o ano, use o ano de referência abaixo ou "
            f"o ano atual; se faltar a data, use {data_padrao_iso}); "
            "2) descricao curta e clara em português (ex.: 'Gelo escama', 'Embalagens'); "
            "3) valor_centavos como inteiro em centavos de Real (ex.: R$ 120,50 -> 12050). "
            "Ignore totais somados ao final se as parcelas já estiverem listadas."
            f"{extra}"
        )
        schema = {
            "type": "OBJECT",
            "properties": {
                "itens": {
                    "type": "ARRAY",
                    "items": {
                        "type": "OBJECT",
                        "properties": {
                            "data": {"type": "STRING"},
                            "descricao": {"type": "STRING"},
                            "valor_centavos": {"type": "INTEGER"},
                        },
                        "required": ["data", "descricao", "valor_centavos"],
                    },
                }
            },
            "required": ["itens"],
        }
        return prompt, schema

    prompt = (
        f"Hoje no Brasil é {hoje_iso} (ano {hoje.year}, mês {hoje.month:02d}). "
        "Analise esta foto de anotações de fechamento diário de caixa no caderno ou comprovante "
        "da Peixaria Golfinho. Uma única página pode conter várias datas diferentes. "
        "Regras: "
        "1) data no formato AAAA-MM-DD (converta datas curtas como '27/11' ou '27/11/26' e "
        "expressões como 'ontem' usando a data/mês de referência); "
        "2) Se para aquela data houver APENAS o valor total vendido no dia (comum no caderno), "
        "defina apenas_total=true, preencha total_centavos em centavos inteiros "
        "(ex.: R$ 2.840,00 -> 284000) "
        "e deixe dinheiro_centavos=0, pix_centavos=0, cartao_centavos=0; "
        "3) Se a imagem mostrar valores separados por meio de pagamento (como Pix, Cartão, "
        "Crédito, Débito ou Dinheiro/Espécie — mesmo que nem todos os três canais estejam "
        "presentes no dia), defina apenas_total=false, preencha cada canal identificado em "
        "centavos (somando crédito + débito em cartao_centavos e usando 0 nos canais ausentes) "
        "e informe a soma em total_centavos."
        f"{extra}"
    )
    schema = {
        "type": "OBJECT",
        "properties": {
            "itens": {
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "data": {"type": "STRING"},
                        "apenas_total": {"type": "BOOLEAN"},
                        "total_centavos": {"type": "INTEGER"},
                        "dinheiro_centavos": {"type": "INTEGER"},
                        "pix_centavos": {"type": "INTEGER"},
                        "cartao_centavos": {"type": "INTEGER"},
                    },
                    "required": [
                        "data",
                        "apenas_total",
                        "total_centavos",
                        "dinheiro_centavos",
                        "pix_centavos",
                        "cartao_centavos",
                    ],
                },
            }
        },
        "required": ["itens"],
    }
    return prompt, schema


def chamar_gemini_json(
    api_key: str,
    modelo: str,
    mime_type: str,
    imagem_base64: str,
    prompt: str,
    schema: dict,
) -> dict:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent"
    corpo = json.dumps(
        {
            "contents": [
                {
                    "parts": [
                        {"text": prompt},
                        {"inline_data": {"mime_type": mime_type, "data": imagem_base64}},
                    ]
                }
            ],
            "generationConfig": {
                "temperature": 0.1,
                "responseMimeType": "application/json",
                "responseSchema": schema,
            },
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=corpo,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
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
                "Limite gratuito momentâneo da leitura por foto atingido. "
                "Aguarde alguns segundos e tente novamente.",
            ) from erro
        raise LeituraFotoIndisponivel(
            503, "Serviço de leitura por foto temporariamente indisponível."
        ) from erro
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as erro:
        raise LeituraFotoIndisponivel(
            503, "Falha de conexão ao analisar a foto. Tente novamente."
        ) from erro

    try:
        texto = envelope["candidates"][0]["content"]["parts"][0]["text"]
        dados = json.loads(texto)
    except (KeyError, IndexError, TypeError, json.JSONDecodeError) as erro:
        raise LeituraFotoIndisponivel(
            422,
            "Não foi possível identificar lançamentos legíveis nesta foto. "
            "Tente uma imagem mais nítida.",
        ) from erro

    if not isinstance(dados, dict):
        raise LeituraFotoIndisponivel(422, "Resposta inesperada ao interpretar a foto.")
    return dados


def _interpretar_data(valor: object, padrao: date) -> date:
    if isinstance(valor, str) and len(valor) >= 10:
        try:
            d = date.fromisoformat(valor[:10])
            if d.year >= 2000:
                return d
        except ValueError:
            pass
    return padrao


def _centavos_seguros(valor: object) -> int | None:
    if isinstance(valor, bool) or not isinstance(valor, int):
        return None
    if 0 <= valor <= MAX_CENTAVOS:
        return valor
    return None


def ler_lancamentos_da_foto(pedido: PedidoLeituraFoto, config: Settings) -> RespostaLeituraFoto:
    if not config.gemini_api_key:
        raise LeituraFotoIndisponivel(
            503,
            "Leitura por foto ainda não configurada. "
            "Adicione GEMINI_API_KEY nas variáveis do servidor.",
        )

    base64_limpo = _validar_base64(pedido.imagem_base64)
    hoje = hoje_brasil()
    data_padrao = _data_referencia_mes(pedido.mes_referencia) or hoje
    prompt, schema = _instrucao_e_schema(pedido.tipo, hoje, pedido.mes_referencia, pedido.contexto)
    bruto = chamar_gemini_json(
        api_key=config.gemini_api_key.get_secret_value(),
        modelo=config.gemini_model,
        mime_type=pedido.mime_type,
        imagem_base64=base64_limpo,
        prompt=prompt,
        schema=schema,
    )

    itens = bruto.get("itens")
    if not isinstance(itens, list):
        itens = []

    if pedido.tipo == "despesas":
        despesas: list[SugestaoDespesaFoto] = []
        for item in itens[:40]:
            if not isinstance(item, dict):
                continue
            desc = str(item.get("descricao") or "").strip()[:160]
            centavos = _centavos_seguros(item.get("valor_centavos"))
            if not desc or centavos is None or centavos <= 0:
                continue
            despesas.append(
                SugestaoDespesaFoto(
                    data=_interpretar_data(item.get("data"), data_padrao),
                    descricao=desc,
                    valor_centavos=centavos,
                )
            )
        return RespostaLeituraFoto(tipo="despesas", despesas=despesas)

    fechamentos: list[SugestaoFechamentoFoto] = []
    for item in itens[:40]:
        if not isinstance(item, dict):
            continue
        data_item = _interpretar_data(item.get("data"), data_padrao)
        apenas_total = bool(item.get("apenas_total", True))
        dinheiro_lido = _centavos_seguros(item.get("dinheiro_centavos")) or 0
        pix_lido = _centavos_seguros(item.get("pix_centavos")) or 0
        cartao_lido = _centavos_seguros(item.get("cartao_centavos")) or 0
        soma_canais = dinheiro_lido + pix_lido + cartao_lido
        total_lido = _centavos_seguros(item.get("total_centavos"))

        if (
            apenas_total
            and (pix_lido > 0 or cartao_lido > 0)
            and 0 < soma_canais <= MAX_CENTAVOS
            and (total_lido is None or total_lido <= 0 or total_lido == soma_canais)
        ):
            apenas_total = False

        if apenas_total:
            total = total_lido
            if total is None or total <= 0:
                total = soma_canais if 0 < soma_canais <= MAX_CENTAVOS else None
            if total is None or total <= 0:
                continue
            fechamentos.append(
                SugestaoFechamentoFoto(
                    data=data_item,
                    apenas_total=True,
                    dinheiro_centavos=total,
                    pix_centavos=0,
                    cartao_centavos=0,
                    total_centavos=total,
                )
            )
        else:
            if soma_canais <= 0 or soma_canais > MAX_CENTAVOS:
                continue
            fechamentos.append(
                SugestaoFechamentoFoto(
                    data=data_item,
                    apenas_total=False,
                    dinheiro_centavos=dinheiro_lido,
                    pix_centavos=pix_lido,
                    cartao_centavos=cartao_lido,
                    total_centavos=soma_canais,
                )
            )

    return RespostaLeituraFoto(tipo="fechamentos", fechamentos=fechamentos)
