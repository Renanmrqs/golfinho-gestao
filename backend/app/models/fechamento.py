from datetime import date, datetime
from uuid import UUID, uuid4

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    String,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class Fechamento(Base):
    __tablename__ = "fechamentos"
    __table_args__ = (
        CheckConstraint("dinheiro_centavos >= 0", name="dinheiro_nao_negativo"),
        CheckConstraint("pix_centavos >= 0", name="pix_nao_negativo"),
        CheckConstraint("cartao_centavos >= 0", name="cartao_nao_negativo"),
        CheckConstraint(
            "dinheiro_centavos::numeric + pix_centavos::numeric + cartao_centavos::numeric "
            "<= 9007199254740991",
            name="total_seguro",
        ),
        CheckConstraint("versao >= 1", name="versao_positiva"),
        CheckConstraint(
            "(NOT apenas_total) OR (pix_centavos = 0 AND cartao_centavos = 0)",
            name="apenas_total_sem_parcelas",
        ),
        CheckConstraint(
            "(excluido_em IS NULL) = (excluido_por_id IS NULL)",
            name="exclusao_com_autor",
        ),
        Index(
            "uq_fechamentos_data_ativa",
            "data",
            unique=True,
            postgresql_where=text("excluido_em IS NULL"),
        ),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    data: Mapped[date] = mapped_column(Date)
    dinheiro_centavos: Mapped[int] = mapped_column(BigInteger)
    pix_centavos: Mapped[int] = mapped_column(BigInteger)
    cartao_centavos: Mapped[int] = mapped_column(BigInteger)
    apenas_total: Mapped[bool] = mapped_column(Boolean, server_default=text("false"), default=False)
    observacao: Mapped[str | None] = mapped_column(String(160), nullable=True)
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

    @property
    def total_centavos(self) -> int:
        return self.dinheiro_centavos + self.pix_centavos + self.cartao_centavos
