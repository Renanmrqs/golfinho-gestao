import json
import os
from pathlib import Path
from typing import Annotated

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError

BACKEND_DIR = Path(__file__).resolve().parents[1]


def padrao_null_pool() -> bool:
    return os.getenv("VERCEL") == "1"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        hide_input_in_errors=True,
    )

    database_url: SecretStr | None = None
    database_null_pool: bool = Field(default_factory=padrao_null_pool)
    access_password_hash: SecretStr | None = None
    auth_cookie_secure: bool = True
    auth_session_days: int = Field(default=365, ge=1, le=365)
    auth_origins: Annotated[list[str], NoDecode] = ["http://localhost:5173"]
    gemini_api_key: SecretStr | None = None
    gemini_model: str = Field(default="gemini-2.5-flash", min_length=3, max_length=80)
    wifi_ssid: str | None = None
    wifi_senha: SecretStr | None = None

    @field_validator("database_url", mode="before")
    @classmethod
    def validar_banco(cls, valor: object) -> object:
        if valor is None or valor == "":
            return None
        texto = valor.get_secret_value() if isinstance(valor, SecretStr) else valor
        try:
            url = make_url(texto)
        except (ArgumentError, TypeError):
            raise ValueError("DATABASE_URL deve ser uma conexão PostgreSQL válida.") from None
        if url.drivername not in {"postgres", "postgresql", "postgresql+psycopg"}:
            raise ValueError("Use PostgreSQL com o driver psycopg.")
        if not url.host or not url.database or not url.username:
            raise ValueError("Informe usuário, host e base em DATABASE_URL.")
        return valor

    @field_validator("auth_origins", mode="before")
    @classmethod
    def validar_origens(cls, valor: object) -> list[str]:
        itens: object = valor
        if isinstance(valor, str):
            texto = valor.strip()
            if not texto:
                raise ValueError("Configure ao menos uma origem em AUTH_ORIGINS.")
            if texto.startswith("["):
                try:
                    itens = json.loads(texto)
                except json.JSONDecodeError as erro:
                    raise ValueError("JSON inválido em AUTH_ORIGINS.") from erro
            else:
                itens = [parte.strip() for parte in texto.split(",") if parte.strip()]
        if not isinstance(itens, list) or not itens:
            raise ValueError("AUTH_ORIGINS deve conter uma ou mais origens.")
        normalizadas: list[str] = []
        for item in itens:
            if not isinstance(item, str) or not item.strip():
                raise ValueError("Origem inválida em AUTH_ORIGINS.")
            origem = item.strip().rstrip("/")
            if origem == "*" or not (origem.startswith("http://") or origem.startswith("https://")):
                raise ValueError("Informe origens explícitas com http:// ou https://.")
            normalizadas.append(origem)
        return normalizadas
