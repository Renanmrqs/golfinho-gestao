"""Cria perfis, fechamentos e histórico, sem inserir dados pessoais ou financeiros."""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0001"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "perfis",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("nome", sa.String(80), nullable=False),
        sa.Column("ativo", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column(
            "criado_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint("length(trim(nome)) > 0", name=op.f("ck_perfis_nome_preenchido")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_perfis")),
    )
    op.create_table(
        "fechamentos",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("data", sa.Date(), nullable=False),
        sa.Column("dinheiro_centavos", sa.BigInteger(), nullable=False),
        sa.Column("pix_centavos", sa.BigInteger(), nullable=False),
        sa.Column("cartao_centavos", sa.BigInteger(), nullable=False),
        sa.Column("versao", sa.Integer(), server_default=sa.text("1"), nullable=False),
        sa.Column("criado_por_id", sa.Uuid(), nullable=False),
        sa.Column("atualizado_por_id", sa.Uuid(), nullable=False),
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
        sa.Column("excluido_por_id", sa.Uuid(), nullable=True),
        sa.CheckConstraint(
            "dinheiro_centavos >= 0", name=op.f("ck_fechamentos_dinheiro_nao_negativo")
        ),
        sa.CheckConstraint("pix_centavos >= 0", name=op.f("ck_fechamentos_pix_nao_negativo")),
        sa.CheckConstraint("cartao_centavos >= 0", name=op.f("ck_fechamentos_cartao_nao_negativo")),
        sa.CheckConstraint(
            "dinheiro_centavos::numeric + pix_centavos::numeric + cartao_centavos::numeric "
            "<= 9007199254740991",
            name=op.f("ck_fechamentos_total_seguro"),
        ),
        sa.CheckConstraint("versao >= 1", name=op.f("ck_fechamentos_versao_positiva")),
        sa.CheckConstraint(
            "(excluido_em IS NULL) = (excluido_por_id IS NULL)",
            name=op.f("ck_fechamentos_exclusao_com_autor"),
        ),
        sa.ForeignKeyConstraint(
            ["criado_por_id"],
            ["perfis.id"],
            ondelete="RESTRICT",
            name=op.f("fk_fechamentos_criado_por_id_perfis"),
        ),
        sa.ForeignKeyConstraint(
            ["atualizado_por_id"],
            ["perfis.id"],
            ondelete="RESTRICT",
            name=op.f("fk_fechamentos_atualizado_por_id_perfis"),
        ),
        sa.ForeignKeyConstraint(
            ["excluido_por_id"],
            ["perfis.id"],
            ondelete="RESTRICT",
            name=op.f("fk_fechamentos_excluido_por_id_perfis"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_fechamentos")),
    )
    op.create_index(
        "uq_fechamentos_data_ativa",
        "fechamentos",
        ["data"],
        unique=True,
        postgresql_where=sa.text("excluido_em IS NULL"),
    )
    op.create_table(
        "eventos_fechamento",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("fechamento_id", sa.Uuid(), nullable=False),
        sa.Column("acao", sa.String(16), nullable=False),
        sa.Column("perfil_id", sa.Uuid(), nullable=False),
        sa.Column("sessao_referencia", sa.Uuid(), nullable=False),
        sa.Column(
            "ocorrido_em", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("antes", postgresql.JSONB(none_as_null=True), nullable=True),
        sa.Column("depois", postgresql.JSONB(none_as_null=True), nullable=False),
        sa.CheckConstraint(
            "acao IN ('criar', 'editar', 'excluir')", name=op.f("ck_eventos_fechamento_acao_valida")
        ),
        sa.CheckConstraint(
            "(acao = 'criar' AND antes IS NULL) OR (acao <> 'criar' AND antes IS NOT NULL)",
            name=op.f("ck_eventos_fechamento_estado_anterior_coerente"),
        ),
        sa.ForeignKeyConstraint(
            ["fechamento_id"],
            ["fechamentos.id"],
            ondelete="RESTRICT",
            name=op.f("fk_eventos_fechamento_fechamento_id_fechamentos"),
        ),
        sa.ForeignKeyConstraint(
            ["perfil_id"],
            ["perfis.id"],
            ondelete="RESTRICT",
            name=op.f("fk_eventos_fechamento_perfil_id_perfis"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_eventos_fechamento")),
    )
    op.create_index(
        "ix_eventos_fechamento_registro_instante",
        "eventos_fechamento",
        ["fechamento_id", "ocorrido_em", "id"],
    )


def downgrade() -> None:
    # Destrutivo: somente em base descartável de desenvolvimento/teste.
    op.drop_table("eventos_fechamento")
    op.drop_table("fechamentos")
    op.drop_table("perfis")
