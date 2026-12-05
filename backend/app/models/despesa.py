from datetime import date, datetime
from uuid import UUID, uuid4

from sqlalchemy import BigInteger, CheckConstraint, DateTime, ForeignKey, Index, String, func, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class Despesa(Base):
    __tablename__ = "despesas"
    __table_args__ = (
        CheckConstraint("valor_centavos BETWEEN 0 AND 9007199254740991", name="valor_seguro"),
        CheckConstraint("length(btrim(descricao)) > 0", name="descricao_preenchida"),
        CheckConstraint("versao >= 1", name="versao_positiva"),
        CheckConstraint(
            "(excluido_em IS NULL) = (excluido_por_id IS NULL)", name="exclusao_com_autor"
        ),
        CheckConstraint(
            "(NOT apenas_mes) OR (EXTRACT(DAY FROM data) = 1)", name="apenas_mes_dia_primeiro"
        ),
        Index("ix_despesas_data_ativa", "data", "id", postgresql_where=text("excluido_em IS NULL")),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    data: Mapped[date]
    apenas_mes: Mapped[bool] = mapped_column(server_default=text("false"))
    descricao: Mapped[str] = mapped_column(String(160))
    valor_centavos: Mapped[int] = mapped_column(BigInteger)
    versao: Mapped[int] = mapped_column(server_default=text("1"))
    criado_por_id: Mapped[UUID] = mapped_column(ForeignKey("perfis.id", ondelete="RESTRICT"))
    atualizado_por_id: Mapped[UUID] = mapped_column(ForeignKey("perfis.id", ondelete="RESTRICT"))
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    atualizado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    excluido_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    excluido_por_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("perfis.id", ondelete="RESTRICT")
    )


class EventoDespesa(Base):
    __tablename__ = "eventos_despesa"
    __table_args__ = (
        CheckConstraint("acao IN ('criar', 'editar', 'excluir')", name="acao_valida"),
        CheckConstraint("(acao = 'criar') = (antes IS NULL)", name="estado_anterior_coerente"),
        Index("ix_eventos_despesa_registro_instante", "despesa_id", "ocorrido_em", "id"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    despesa_id: Mapped[UUID] = mapped_column(ForeignKey("despesas.id", ondelete="RESTRICT"))
    acao: Mapped[str] = mapped_column(String(16))
    perfil_id: Mapped[UUID] = mapped_column(ForeignKey("perfis.id", ondelete="RESTRICT"))
    sessao_referencia: Mapped[UUID]
    ocorrido_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    antes: Mapped[dict | None] = mapped_column(JSONB(none_as_null=True))
    depois: Mapped[dict] = mapped_column(JSONB(none_as_null=True))
