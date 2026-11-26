"""Despesas manuais e histórico de alterações."""

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "despesas",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("data", sa.Date(), nullable=False),
        sa.Column("descricao", sa.String(160), nullable=False),
        sa.Column("valor_centavos", sa.BigInteger(), nullable=False),
        sa.Column("versao", sa.Integer(), server_default=sa.text("1"), nullable=False),
        sa.Column(
            "criado_por_id",
            sa.Uuid(),
            sa.ForeignKey("perfis.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "atualizado_por_id",
            sa.Uuid(),
            sa.ForeignKey("perfis.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "criado_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "atualizado_em",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column("excluido_em", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "excluido_por_id",
            sa.Uuid(),
            sa.ForeignKey("perfis.id", ondelete="RESTRICT"),
            nullable=True,
        ),
        sa.CheckConstraint("valor_centavos BETWEEN 0 AND 9007199254740991", name="valor_seguro"),
        sa.CheckConstraint("length(btrim(descricao)) > 0", name="descricao_preenchida"),
        sa.CheckConstraint("versao >= 1", name="versao_positiva"),
        sa.CheckConstraint(
            "(excluido_em IS NULL) = (excluido_por_id IS NULL)", name="exclusao_com_autor"
        ),
    )
    op.create_index(
        "ix_despesas_data_ativa",
        "despesas",
        ["data", "id"],
        postgresql_where=sa.text("excluido_em IS NULL"),
    )
    op.create_table(
        "eventos_despesa",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "despesa_id",
            sa.Uuid(),
            sa.ForeignKey("despesas.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("acao", sa.String(16), nullable=False),
        sa.Column(
            "perfil_id", sa.Uuid(), sa.ForeignKey("perfis.id", ondelete="RESTRICT"), nullable=False
        ),
        sa.Column("sessao_referencia", sa.Uuid(), nullable=False),
        sa.Column(
            "ocorrido_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("antes", JSONB(none_as_null=True), nullable=True),
        sa.Column("depois", JSONB(none_as_null=True), nullable=False),
        sa.CheckConstraint("acao IN ('criar', 'editar', 'excluir')", name="acao_valida"),
        sa.CheckConstraint("(acao = 'criar') = (antes IS NULL)", name="estado_anterior_coerente"),
    )
    op.create_index(
        "ix_eventos_despesa_registro_instante",
        "eventos_despesa",
        ["despesa_id", "ocorrido_em", "id"],
    )


def downgrade() -> None:
    op.drop_table("eventos_despesa")
    op.drop_table("despesas")
