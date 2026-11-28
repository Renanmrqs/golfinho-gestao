import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, func, select, text
from sqlalchemy.orm import Session

from app.config import Settings
from app.models import Sessao, TentativaAcesso
from app.senhas import verificar_senha

JANELA_TENTATIVAS = timedelta(minutes=1)
LIMITE_TENTATIVAS = 10


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def credencial_atual(config: Settings) -> str:
    if config.access_password_hash is None:
        return ""
    return hash_token(config.access_password_hash.get_secret_value())


def entrar(db: Session, config: Settings, senha: str) -> tuple[int, str | None, Sessao | None]:
    """Chamador confirma a transação inclusive em senha inválida, para contar tentativas."""
    db.execute(text("SELECT pg_advisory_xact_lock(703541902)"))
    agora = datetime.now(UTC)
    db.execute(
        delete(TentativaAcesso).where(TentativaAcesso.ocorrido_em < agora - JANELA_TENTATIVAS)
    )
    falhas = db.scalar(select(func.count()).select_from(TentativaAcesso))
    if falhas >= LIMITE_TENTATIVAS:
        return 429, None, None
    if not verificar_senha(senha, config.access_password_hash.get_secret_value()):
        db.add(TentativaAcesso(ocorrido_em=agora))
        return 401, None, None
    db.execute(delete(TentativaAcesso))
    token = secrets.token_urlsafe(32)
    sessao = Sessao(
        token_hash=hash_token(token),
        credencial_hash=credencial_atual(config),
        expira_em=agora + timedelta(days=config.auth_session_days),
    )
    db.add(sessao)
    db.flush()
    return 200, token, sessao
