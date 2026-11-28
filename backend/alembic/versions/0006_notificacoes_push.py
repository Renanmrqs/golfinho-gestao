"""Cria tabelas configuracao_push e inscricoes_push para Web Push."""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0006"
down_revision: str | Sequence[str] | None = "0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "configuracao_push",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("chave_publica", sa.String(128), nullable=False),
        sa.Column("chave_privada_pem", sa.Text(), nullable=False),
        sa.Column(
            "criado_em",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint("id = 1", name=op.f("ck_configuracao_push_registro_unico")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_configuracao_push")),
    )
    op.create_table(
        "inscricoes_push",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("endpoint", sa.Text(), nullable=False),
        sa.Column("p256dh", sa.String(128), nullable=False),
        sa.Column("auth", sa.String(64), nullable=False),
        sa.Column("perfil_id", sa.Uuid(), nullable=False),
        sa.Column(
            "criado_em",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "atualizado_em",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["perfil_id"],
            ["perfis.id"],
            ondelete="RESTRICT",
            name=op.f("fk_inscricoes_push_perfil_id_perfis"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_inscricoes_push")),
        sa.UniqueConstraint("endpoint", name=op.f("uq_inscricoes_push_endpoint")),
    )


def downgrade() -> None:
    op.drop_table("inscricoes_push")
    op.drop_table("configuracao_push")
