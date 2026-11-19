from datetime import UTC, datetime
from typing import Annotated

from fastapi import Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_session
from app.models import Perfil, Sessao
from app.services.acesso import credencial_atual, hash_token

COOKIE_ACESSO = "golfinho_sessao"
Banco = Annotated[Session, Depends(get_session)]


def validar_origem(request: Request) -> None:
    """Origem explícita e cabeçalho próprio protegem inclusive entrada contra CSRF."""
    if (
        request.headers.get("origin") not in request.app.state.config.auth_origins
        or request.headers.get("x-golfinho-request") != "1"
    ):
        raise HTTPException(status_code=403, detail="Origem da solicitação não autorizada.")


def sessao_autenticada(request: Request, db: Banco) -> Sessao:
    config = request.app.state.config
    token = request.cookies.get(COOKIE_ACESSO)
    if not config.access_password_hash or not token or len(token) > 128:
        raise HTTPException(status_code=401, detail="Entre para continuar.")
    sessao = db.scalar(
        select(Sessao).where(Sessao.token_hash == hash_token(token)).with_for_update()
    )
    if (
        sessao is None
        or sessao.revogado_em is not None
        or sessao.expira_em <= datetime.now(UTC)
        or sessao.credencial_hash != credencial_atual(config)
    ):
        raise HTTPException(status_code=401, detail="Sessão encerrada. Entre novamente.")
    return sessao


Acesso = Annotated[Sessao, Depends(sessao_autenticada)]


def perfil_autorizado(sessao: Acesso, db: Banco) -> Perfil:
    perfil = db.get(Perfil, sessao.perfil_id) if sessao.perfil_id else None
    if perfil is None or not perfil.ativo:
        raise HTTPException(status_code=403, detail="Selecione um perfil ativo para continuar.")
    return perfil
