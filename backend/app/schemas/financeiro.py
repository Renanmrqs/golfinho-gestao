from datetime import date, datetime, timedelta, timezone
from re import fullmatch
from typing import Annotated

from pydantic import BeforeValidator, Field

MAX_CENTAVOS = 9_007_199_254_740_991
FUSO_BRASIL = timezone(timedelta(hours=-3))
Centavos = Annotated[int, Field(strict=True, ge=0, le=MAX_CENTAVOS)]
Versao = Annotated[int, Field(ge=1, le=2_147_483_647)]


def hoje_brasil() -> date:
    return datetime.now(FUSO_BRASIL).date()


def validar_formato_data(valor: object) -> object:
    if not isinstance(valor, str) or fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", valor) is None:
        raise ValueError("Use uma data no formato AAAA-MM-DD.")
    return valor


DataOperacional = Annotated[date, BeforeValidator(validar_formato_data)]
