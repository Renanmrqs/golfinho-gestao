from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

TipoLeituraFoto = Literal["despesas", "fechamentos"]
MimeImagemSuportado = Literal["image/jpeg", "image/png", "image/webp"]


class PedidoLeituraFoto(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tipo: TipoLeituraFoto
    mime_type: MimeImagemSuportado
    imagem_base64: str = Field(min_length=16, max_length=4_500_000)
    mes_referencia: str | None = Field(default=None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$")
    contexto: str | None = Field(default=None, max_length=240)


class SugestaoDespesaFoto(BaseModel):
    data: date
    descricao: str
    valor_centavos: int


class SugestaoFechamentoFoto(BaseModel):
    data: date
    apenas_total: bool
    dinheiro_centavos: int
    pix_centavos: int
    cartao_centavos: int
    total_centavos: int


class RespostaLeituraFoto(BaseModel):
    tipo: TipoLeituraFoto
    despesas: list[SugestaoDespesaFoto] = Field(default_factory=list)
    fechamentos: list[SugestaoFechamentoFoto] = Field(default_factory=list)
