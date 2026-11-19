from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, SecretStr


class Entrada(BaseModel):
    senha: SecretStr = Field(min_length=1, max_length=256)


class SelecionarPerfil(BaseModel):
    perfil_id: UUID


class PerfilPublico(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    nome: str


class AcessoPublico(BaseModel):
    expira_em: datetime
    perfil: PerfilPublico | None
