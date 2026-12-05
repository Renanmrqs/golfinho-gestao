from datetime import date, datetime
from typing import Annotated
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    field_validator,
    model_validator,
)

from app.schemas.financeiro import Centavos, DataOperacional, Versao


class CriarDespesa(BaseModel):
    model_config = ConfigDict(extra="forbid")

    data: DataOperacional
    apenas_mes: bool = False
    descricao: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)
    ]
    valor_centavos: Centavos

    @field_validator("descricao")
    @classmethod
    def validar_descricao(cls, valor: str) -> str:
        if "\x00" in valor:
            raise ValueError("Descrição inválida.")
        return valor

    @model_validator(mode="after")
    def normalizar_dia_apenas_mes(self) -> "CriarDespesa":
        if self.apenas_mes:
            self.data = date(self.data.year, self.data.month, 1)
        return self


class EditarDespesa(CriarDespesa):
    versao: Annotated[Versao, Field(strict=True)]


class DespesaPublica(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    origem_conta_id: UUID | None = None
    data: date
    apenas_mes: bool = False
    descricao: str
    valor_centavos: int
    versao: int
    criado_por_id: UUID
    atualizado_por_id: UUID
    criado_em: datetime
    atualizado_em: datetime
