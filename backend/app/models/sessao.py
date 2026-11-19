from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class Sessao(Base):
    __tablename__ = "sessoes"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    credencial_hash: Mapped[str] = mapped_column(String(64))
    perfil_id: Mapped[UUID | None] = mapped_column(ForeignKey("perfis.id", ondelete="RESTRICT"))
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expira_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    revogado_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class TentativaAcesso(Base):
    __tablename__ = "tentativas_acesso"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    ocorrido_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
