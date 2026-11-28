from pydantic import BaseModel, ConfigDict, Field


class ChavesInscricaoPush(BaseModel):
    model_config = ConfigDict(extra="forbid")

    p256dh: str = Field(min_length=40, max_length=128)
    auth: str = Field(min_length=16, max_length=64)


class SalvarInscricaoPush(BaseModel):
    model_config = ConfigDict(extra="forbid")

    endpoint: str = Field(min_length=16, max_length=2048)
    keys: ChavesInscricaoPush


class RemoverInscricaoPush(BaseModel):
    model_config = ConfigDict(extra="forbid")

    endpoint: str = Field(min_length=16, max_length=2048)


class PedidoTestePush(BaseModel):
    model_config = ConfigDict(extra="forbid")

    endpoint: str | None = Field(default=None, max_length=2048)


class ChavePublicaPush(BaseModel):
    chave_publica: str


class ResultadoPush(BaseModel):
    enviados: int
