from pathlib import Path

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError

BACKEND_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        hide_input_in_errors=True,
    )

    database_url: SecretStr | None = None
    access_password_hash: SecretStr | None = None
    auth_cookie_secure: bool = True
    auth_session_days: int = Field(default=30, ge=1, le=90)
    auth_origins: list[str] = ["http://localhost:5173"]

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
