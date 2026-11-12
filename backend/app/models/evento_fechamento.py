from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class EventoFechamento(Base):
    __tablename__ = "eventos_fechamento"
    __table_args__ = (
        CheckConstraint("acao IN ('criar', 'editar', 'excluir')", name="acao_valida"),
        CheckConstraint(
            "(acao = 'criar' AND antes IS NULL) OR (acao <> 'criar' AND antes IS NOT NULL)",
            name="estado_anterior_coerente",
        ),
        Index("ix_eventos_fechamento_registro_instante", "fechamento_id", "ocorrido_em", "id"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    fechamento_id: Mapped[UUID] = mapped_column(ForeignKey("fechamentos.id", ondelete="RESTRICT"))
    acao: Mapped[str] = mapped_column(String(16))
    perfil_id: Mapped[UUID] = mapped_column(ForeignKey("perfis.id", ondelete="RESTRICT"))
    # Referência interna não secreta; a FK depende do futuro modelo de sessões.
    sessao_referencia: Mapped[UUID]
    ocorrido_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    antes: Mapped[dict | None] = mapped_column(JSONB(none_as_null=True))
    depois: Mapped[dict] = mapped_column(JSONB(none_as_null=True))
