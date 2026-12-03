from typing import Annotated

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel

from app.acesso import perfil_autorizado
from app.models import Perfil

router = APIRouter(prefix="/api/v1/wifi", tags=["wifi"])
PerfilAtual = Annotated[Perfil, Depends(perfil_autorizado)]


class WifiLojaResposta(BaseModel):
    configurado: bool
    ssid: str | None = None
    senha: str | None = None


@router.get("", response_model=WifiLojaResposta)
def obter_wifi_loja(
    request: Request,
    _perfil: PerfilAtual,
) -> WifiLojaResposta:
    config = request.app.state.config
    ssid = (config.wifi_ssid or "").strip()
    senha = config.wifi_senha.get_secret_value().strip() if config.wifi_senha else ""
    if not ssid or not senha:
        return WifiLojaResposta(configurado=False)
    return WifiLojaResposta(configurado=True, ssid=ssid, senha=senha)
