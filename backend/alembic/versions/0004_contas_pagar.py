"""Contas a pagar e histórico de alterações."""

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

from alembic import op

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "contas_pagar",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("descricao", sa.String(160), nullable=False),
        sa.Column("vencimento", sa.Date(), nullable=False),
        sa.Column("valor_centavos", sa.BigInteger(), nullable=False),
        sa.Column("pago_em_data", sa.Date(), nullable=True),
        sa.Column(
            "pago_por_id",
            sa.Uuid(),
            sa.ForeignKey("perfis.id", ondelete="RESTRICT"),
            nullable=True,
        ),
        sa.Column("pago_registrado_em", sa.DateTime(timezone=True), nullable=True),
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
            "(pago_em_data IS NULL) = (pago_por_id IS NULL) "
            "AND (pago_em_data IS NULL) = (pago_registrado_em IS NULL)",
            name="pagamento_completo",
        ),
        sa.CheckConstraint(
            "(excluido_em IS NULL) = (excluido_por_id IS NULL)", name="exclusao_com_autor"
        ),
        sa.CheckConstraint(
            "NOT (excluido_em IS NOT NULL AND pago_em_data IS NOT NULL)",
            name="exclusao_exige_conta_aberta",
        ),
    )
    op.create_index(
        "ix_contas_pagar_vencimento_ativa",
        "contas_pagar",
        ["vencimento", "id"],
        postgresql_where=sa.text("excluido_em IS NULL"),
    )
    op.create_index(
        "ix_contas_pagar_pagamento_ativa",
        "contas_pagar",
        ["pago_em_data", "id"],
        postgresql_where=sa.text("excluido_em IS NULL AND pago_em_data IS NOT NULL"),
    )
    op.create_table(
        "eventos_conta_pagar",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "conta_id",
            sa.Uuid(),
            sa.ForeignKey("contas_pagar.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("acao", sa.String(24), nullable=False),
        sa.Column(
            "perfil_id", sa.Uuid(), sa.ForeignKey("perfis.id", ondelete="RESTRICT"), nullable=False
        ),
        sa.Column("sessao_referencia", sa.Uuid(), nullable=False),
        sa.Column(
            "ocorrido_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("antes", JSONB(none_as_null=True), nullable=True),
        sa.Column("depois", JSONB(none_as_null=True), nullable=False),
        sa.CheckConstraint(
            "acao IN ('criar', 'editar', 'pagar', 'desfazer_pagamento', 'excluir')",
            name="acao_valida",
        ),
        sa.CheckConstraint("(acao = 'criar') = (antes IS NULL)", name="estado_anterior_coerente"),
    )
    op.create_index(
        "ix_eventos_conta_pagar_registro_instante",
        "eventos_conta_pagar",
        ["conta_id", "ocorrido_em", "id"],
    )


def downgrade() -> None:
    op.drop_table("eventos_conta_pagar")
    op.drop_table("contas_pagar")
