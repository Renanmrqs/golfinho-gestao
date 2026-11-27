from datetime import date, datetime
from uuid import UUID, uuid4

from sqlalchemy import BigInteger, CheckConstraint, DateTime, ForeignKey, Index, String, func, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class ContaPagar(Base):
    __tablename__ = "contas_pagar"
    __table_args__ = (
        CheckConstraint("valor_centavos BETWEEN 0 AND 9007199254740991", name="valor_seguro"),
        CheckConstraint("length(btrim(descricao)) > 0", name="descricao_preenchida"),
        CheckConstraint("versao >= 1", name="versao_positiva"),
        CheckConstraint(
            "(pago_em_data IS NULL) = (pago_por_id IS NULL) "
            "AND (pago_em_data IS NULL) = (pago_registrado_em IS NULL)",
            name="pagamento_completo",
        ),
        CheckConstraint(
            "(excluido_em IS NULL) = (excluido_por_id IS NULL)", name="exclusao_com_autor"
        ),
        CheckConstraint(
            "NOT (excluido_em IS NOT NULL AND pago_em_data IS NOT NULL)",
            name="exclusao_exige_conta_aberta",
        ),
        Index(
            "ix_contas_pagar_vencimento_ativa",
            "vencimento",
            "id",
            postgresql_where=text("excluido_em IS NULL"),
        ),
        Index(
            "ix_contas_pagar_pagamento_ativa",
            "pago_em_data",
            "id",
            postgresql_where=text("excluido_em IS NULL AND pago_em_data IS NOT NULL"),
        ),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    descricao: Mapped[str] = mapped_column(String(160))
    vencimento: Mapped[date]
    valor_centavos: Mapped[int] = mapped_column(BigInteger)
    pago_em_data: Mapped[date | None]
    pago_por_id: Mapped[UUID | None] = mapped_column(ForeignKey("perfis.id", ondelete="RESTRICT"))
    pago_registrado_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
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


class EventoContaPagar(Base):
    __tablename__ = "eventos_conta_pagar"
    __table_args__ = (
        CheckConstraint(
            "acao IN ('criar', 'editar', 'pagar', 'desfazer_pagamento', 'excluir')",
            name="acao_valida",
        ),
        CheckConstraint("(acao = 'criar') = (antes IS NULL)", name="estado_anterior_coerente"),
        Index("ix_eventos_conta_pagar_registro_instante", "conta_id", "ocorrido_em", "id"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    conta_id: Mapped[UUID] = mapped_column(ForeignKey("contas_pagar.id", ondelete="RESTRICT"))
    acao: Mapped[str] = mapped_column(String(24))
    perfil_id: Mapped[UUID] = mapped_column(ForeignKey("perfis.id", ondelete="RESTRICT"))
    sessao_referencia: Mapped[UUID]
    ocorrido_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    antes: Mapped[dict | None] = mapped_column(JSONB(none_as_null=True))
    depois: Mapped[dict] = mapped_column(JSONB(none_as_null=True))
