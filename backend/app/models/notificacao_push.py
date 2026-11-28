from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class ConfiguracaoPush(Base):
    __tablename__ = "configuracao_push"
    __table_args__ = (CheckConstraint("id = 1", name="registro_unico"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    chave_publica: Mapped[str] = mapped_column(String(128))
    chave_privada_pem: Mapped[str] = mapped_column(Text)
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class InscricaoPush(Base):
    __tablename__ = "inscricoes_push"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    endpoint: Mapped[str] = mapped_column(Text, unique=True)
    p256dh: Mapped[str] = mapped_column(String(128))
    auth: Mapped[str] = mapped_column(String(64))
    perfil_id: Mapped[UUID] = mapped_column(ForeignKey("perfis.id", ondelete="RESTRICT"))
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    atualizado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
