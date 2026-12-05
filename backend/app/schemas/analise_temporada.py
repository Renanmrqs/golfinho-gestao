from pydantic import BaseModel, ConfigDict, Field


class NotaDiaTemporada(BaseModel):
    model_config = ConfigDict(extra="forbid")

    data: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    total_centavos: int = Field(ge=0)
    observacao: str = Field(min_length=1, max_length=160)


class PedidoAnaliseTemporada(BaseModel):
    model_config = ConfigDict(extra="forbid")

    titulo: str = Field(min_length=1, max_length=120)
    subtitulo: str = Field(min_length=1, max_length=160)
    total_atual_centavos: int = Field(ge=0)
    dias_atual: int = Field(ge=0, le=366)
    total_anterior_justo_centavos: int = Field(ge=0)
    meta_anterior_fechado_centavos: int = Field(ge=0)
    variacao_justa_pct: float | None = None
    projecao_centavos: int | None = Field(default=None, ge=0)
    media_fds_atual_centavos: int = Field(default=0, ge=0)
    media_fds_anterior_centavos: int = Field(default=0, ge=0)
    media_uteis_atual_centavos: int = Field(default=0, ge=0)
    media_uteis_anterior_centavos: int = Field(default=0, ge=0)
    notas_dias: list[NotaDiaTemporada] = Field(default_factory=list, max_length=35)
    contexto_geral: str | None = Field(default=None, max_length=240)


class RespostaAnaliseTemporada(BaseModel):
    tendencia: str
    atencao: str
    proximo_passo: str
