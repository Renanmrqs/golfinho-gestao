from io import StringIO
from pathlib import Path

from alembic.config import Config
from alembic.script import ScriptDirectory

from alembic import command

BACKEND = Path(__file__).resolve().parents[1]


def test_migracao_inicial_gera_sql_postgresql_sem_conexao():
    output = StringIO()
    config = Config(str(BACKEND / "alembic.ini"), output_buffer=output)
    assert ScriptDirectory.from_config(config).get_heads() == ["0006"]
    command.upgrade(config, "head", sql=True)
    sql = output.getvalue()
    assert "CREATE TABLE perfis" in sql
    assert "CREATE TABLE eventos_fechamento" in sql
    assert "CREATE UNIQUE INDEX uq_fechamentos_data_ativa" in sql
    assert "WHERE excluido_em IS NULL" in sql
    assert "9007199254740991" in sql
    assert "CREATE TABLE sessoes" in sql
    assert "CREATE TABLE tentativas_acesso" in sql
    assert "CREATE TABLE despesas" in sql
    assert "CREATE TABLE eventos_despesa" in sql
    assert "CREATE TABLE contas_pagar" in sql
    assert "CREATE TABLE eventos_conta_pagar" in sql
    assert "apenas_total" in sql
    assert "CREATE TABLE configuracao_push" in sql
    assert "CREATE TABLE inscricoes_push" in sql
