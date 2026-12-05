"""Adiciona flag apenas_mes em despesas para lançamentos mensais sem dia exato."""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0007"
down_revision: str | Sequence[str] | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "despesas",
        sa.Column(
            "apenas_mes",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
    )
    op.create_check_constraint(
        op.f("ck_despesas_apenas_mes_dia_primeiro"),
        "despesas",
        "(NOT apenas_mes) OR (EXTRACT(DAY FROM data) = 1)",
    )


def downgrade() -> None:
    op.drop_constraint(
        op.f("ck_despesas_apenas_mes_dia_primeiro"),
        "despesas",
        type_="check",
    )
    op.drop_column("despesas", "apenas_mes")
