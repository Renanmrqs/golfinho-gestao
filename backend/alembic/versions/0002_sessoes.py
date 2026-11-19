"""Sessões revogáveis e controle persistente de tentativas de entrada."""

import sqlalchemy as sa

from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "sessoes",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("token_hash", sa.String(64), nullable=False),
        sa.Column("credencial_hash", sa.String(64), nullable=False),
        sa.Column("perfil_id", sa.Uuid(), nullable=True),
        sa.Column(
            "criado_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("expira_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revogado_em", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_sessoes")),
        sa.UniqueConstraint("token_hash", name=op.f("uq_sessoes_token_hash")),
        sa.ForeignKeyConstraint(
            ["perfil_id"],
            ["perfis.id"],
            ondelete="RESTRICT",
            name=op.f("fk_sessoes_perfil_id_perfis"),
        ),
    )
    op.create_table(
        "tentativas_acesso",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("ocorrido_em", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_tentativas_acesso")),
    )
    op.create_index("ix_tentativas_acesso_ocorrido_em", "tentativas_acesso", ["ocorrido_em"])


def downgrade() -> None:
    op.drop_table("tentativas_acesso")
    op.drop_table("sessoes")
