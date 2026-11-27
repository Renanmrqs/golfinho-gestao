from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

from app.models import ContaPagar
from app.schemas.financeiro import Centavos, DataOperacional, Versao, hoje_brasil

SituacaoConta = Literal["pendente", "vencida", "paga"]


def calcular_situacao(vencimento: date, pago_em_data: date | None, hoje: date) -> SituacaoConta:
    if pago_em_data is not None:
        return "paga"
    if vencimento < hoje:
        return "vencida"
    return "pendente"


class CriarContaPagar(BaseModel):
    model_config = ConfigDict(extra="forbid")

    descricao: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)
    ]
    vencimento: DataOperacional
    valor_centavos: Centavos

    @field_validator("descricao")
    @classmethod
    def validar_descricao(cls, valor: str) -> str:
        if "\x00" in valor:
            raise ValueError("Descrição inválida.")
        return valor


class EditarContaPagar(CriarContaPagar):
    versao: Annotated[Versao, Field(strict=True)]


class RegistrarPagamentoConta(BaseModel):
    model_config = ConfigDict(extra="forbid")

    data: DataOperacional
    versao: Annotated[Versao, Field(strict=True)]


class ContaPagarPublica(BaseModel):
    id: UUID
    descricao: str
    vencimento: date
    valor_centavos: int
    situacao: SituacaoConta
    pago_em_data: date | None
    pago_por_id: UUID | None
    pago_registrado_em: datetime | None
    versao: int
    criado_por_id: UUID
    atualizado_por_id: UUID
    criado_em: datetime
    atualizado_em: datetime

    @classmethod
    def de_modelo(cls, conta: ContaPagar, hoje: date | None = None) -> "ContaPagarPublica":
        referencia = hoje if hoje is not None else hoje_brasil()
        return cls(
            id=conta.id,
            descricao=conta.descricao,
            vencimento=conta.vencimento,
            valor_centavos=conta.valor_centavos,
            situacao=calcular_situacao(conta.vencimento, conta.pago_em_data, referencia),
            pago_em_data=conta.pago_em_data,
            pago_por_id=conta.pago_por_id,
            pago_registrado_em=conta.pago_registrado_em,
            versao=conta.versao,
            criado_por_id=conta.criado_por_id,
            atualizado_por_id=conta.atualizado_por_id,
            criado_em=conta.criado_em,
            atualizado_em=conta.atualizado_em,
        )
