from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request

from app.acesso import perfil_autorizado, validar_origem
from app.models import Perfil
from app.schemas.analise_temporada import PedidoAnaliseTemporada, RespostaAnaliseTemporada
from app.schemas.leitor_foto import PedidoLeituraFoto, RespostaLeituraFoto
from app.services.analise_temporada import analisar_temporada_ia
from app.services.leitor_foto import LeituraFotoIndisponivel, ler_lancamentos_da_foto

router = APIRouter(prefix="/api/v1/ia", tags=["IA e Leitura por Foto"])
PerfilAtivo = Annotated[Perfil, Depends(perfil_autorizado)]


@router.post(
    "/ler-foto",
    dependencies=[Depends(validar_origem)],
    response_model=RespostaLeituraFoto,
)
def ler_foto(pedido: PedidoLeituraFoto, request: Request, perfil: PerfilAtivo):
    try:
        return ler_lancamentos_da_foto(pedido, request.app.state.config)
    except LeituraFotoIndisponivel as erro:
        raise HTTPException(status_code=erro.status, detail=erro.mensagem) from erro


@router.post(
    "/analisar-temporada",
    dependencies=[Depends(validar_origem)],
    response_model=RespostaAnaliseTemporada,
)
def analisar_temporada(pedido: PedidoAnaliseTemporada, request: Request, perfil: PerfilAtivo):
    try:
        return analisar_temporada_ia(pedido, request.app.state.config)
    except LeituraFotoIndisponivel as erro:
        raise HTTPException(status_code=erro.status, detail=erro.mensagem) from erro
