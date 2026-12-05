from datetime import date, datetime
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.financeiro import MAX_CENTAVOS, Centavos, DataOperacional, Versao


class ValoresFechamento(BaseModel):
    model_config = ConfigDict(extra="forbid")

    dinheiro_centavos: Centavos
    pix_centavos: Centavos
    cartao_centavos: Centavos
    apenas_total: bool = False
    observacao: str | None = Field(default=None, max_length=160)

    @field_validator("observacao")
    @classmethod
    def validar_observacao(cls, valor: str | None) -> str | None:
        if valor is None:
            return None
        if "\x00" in valor:
            raise ValueError("Observação inválida.")
        limpo = valor.strip()
        return limpo if limpo else None

    @model_validator(mode="after")
    def validar_total(self):
        if self.dinheiro_centavos + self.pix_centavos + self.cartao_centavos > MAX_CENTAVOS:
            raise ValueError("Total acima do limite.")
        if self.apenas_total and (self.pix_centavos != 0 or self.cartao_centavos != 0):
            raise ValueError("No modo apenas total, Pix e Cartão devem ser zero.")
        return self


class CriarFechamento(ValoresFechamento):
    data: DataOperacional


class EditarFechamento(ValoresFechamento):
    data: DataOperacional | None = None
    versao: Annotated[Versao, Field(strict=True)]


class FechamentoPublico(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    data: date
    dinheiro_centavos: int
    pix_centavos: int
    cartao_centavos: int
    apenas_total: bool
    observacao: str | None = None
    total_centavos: int
    versao: int
    criado_por_id: UUID
    atualizado_por_id: UUID
    criado_em: datetime
    atualizado_em: datetime
