"""Adiciona flag apenas_total em fechamentos para registros históricos do caderno."""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0005"
down_revision: str | Sequence[str] | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "fechamentos",
        sa.Column(
            "apenas_total",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
    )
    op.create_check_constraint(
        op.f("ck_fechamentos_apenas_total_sem_parcelas"),
        "fechamentos",
        "(NOT apenas_total) OR (pix_centavos = 0 AND cartao_centavos = 0)",
    )


def downgrade() -> None:
    op.drop_constraint(
        op.f("ck_fechamentos_apenas_total_sem_parcelas"),
        "fechamentos",
        type_="check",
    )
    op.drop_column("fechamentos", "apenas_total")
