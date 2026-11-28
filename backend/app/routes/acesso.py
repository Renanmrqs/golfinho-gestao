from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import select

from app.acesso import COOKIE_ACESSO, Acesso, Banco, validar_origem
from app.config import Settings
from app.models import Perfil
from app.schemas.acesso import AcessoPublico, Entrada, PerfilPublico, SelecionarPerfil
from app.services.acesso import entrar

router = APIRouter(prefix="/api/v1/acesso", tags=["Acesso"])
mutacao = [Depends(validar_origem)]


def gravar_cookie_sessao(response: Response, token: str, config: Settings) -> None:
    response.set_cookie(
        COOKIE_ACESSO,
        token,
        max_age=config.auth_session_days * 86400,
        httponly=True,
        secure=config.auth_cookie_secure,
        samesite="strict",
        path="/api",
    )


@router.post("/entrar", dependencies=mutacao, response_model=AcessoPublico)
def login(dados: Entrada, request: Request, response: Response, db: Banco):
    config = request.app.state.config
    if not config.access_password_hash:
        raise HTTPException(status_code=503, detail="Acesso ainda não configurado.")
    with db.begin():
        status, token, sessao = entrar(db, config, dados.senha.get_secret_value())
    if status != 200:
        raise HTTPException(
            status_code=status,
            detail="Muitas tentativas seguidas. Aguarde 1 minuto antes de tentar novamente."
            if status == 429
            else "Senha inválida.",
            headers={"Retry-After": "60"} if status == 429 else None,
        )
    gravar_cookie_sessao(response, token, config)
    return {"expira_em": sessao.expira_em, "perfil": None}


@router.get("/sessao", response_model=AcessoPublico)
def consultar(request: Request, response: Response, sessao: Acesso, db: Banco):
    config = request.app.state.config
    agora = datetime.now(UTC)
    prazo = timedelta(days=config.auth_session_days)
    # Renova automaticamente a sessão e o cookie quando já passou pelo menos 1 dia.
    if config.auth_session_days > 1 and sessao.expira_em <= agora + prazo - timedelta(days=1):
        sessao.expira_em = agora + prazo
        db.commit()
        token = request.cookies.get(COOKIE_ACESSO)
        if token:
            gravar_cookie_sessao(response, token, config)
    perfil = db.get(Perfil, sessao.perfil_id) if sessao.perfil_id else None
    return {"expira_em": sessao.expira_em, "perfil": perfil if perfil and perfil.ativo else None}


@router.get("/perfis", response_model=list[PerfilPublico])
def listar(sessao: Acesso, db: Banco):
    return db.scalars(select(Perfil).where(Perfil.ativo.is_(True)).order_by(Perfil.nome)).all()


@router.put("/perfil", dependencies=mutacao, response_model=AcessoPublico)
def selecionar(dados: SelecionarPerfil, sessao: Acesso, db: Banco):
    perfil = db.get(Perfil, dados.perfil_id)
    if perfil is None or not perfil.ativo:
        raise HTTPException(status_code=404, detail="Perfil não disponível.")
    sessao.perfil_id = perfil.id
    db.commit()
    return {"expira_em": sessao.expira_em, "perfil": perfil}


@router.post("/sair", dependencies=mutacao, status_code=204)
def sair(request: Request, response: Response, sessao: Acesso, db: Banco):
    sessao.revogado_em = datetime.now(UTC)
    db.commit()
    response.delete_cookie(
        COOKIE_ACESSO,
        path="/api",
        httponly=True,
        secure=request.app.state.config.auth_cookie_secure,
        samesite="strict",
    )
