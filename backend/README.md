# Backend — Golfinho Gestão

Primeiro bloco de implementação, em 09/11/2026: estrutura FastAPI, configuração, conexão PostgreSQL,
modelos de perfis/fechamentos/eventos, migração inicial e verificações da API. O frontend continua
usando dados fictícios no navegador. Ainda não há autenticação ou operações financeiras HTTP.

## Como entender este bloco

Leia nesta ordem, sem precisar acompanhar todos os arquivos de uma vez:

1. `app/main.py`: monta a aplicação e registra as rotas. `create_app` permite criar uma instância
   independente em cada teste. O `lifespan` prepara o gerenciador do banco ao iniciar e libera
   suas conexões ao encerrar. Não cria tabelas automaticamente.
2. `app/routes/health.py`: responde `GET /health` e `GET /health/ready`. A primeira verifica que
   a API responde; a segunda executa `SELECT 1` no banco. API funcionando não significa banco
   disponível. Prontidão do banco também não certifica migrações, autenticação ou módulos prontos.
3. `app/config.py`: lê configuração do ambiente ou de `backend/.env`, independentemente do
   diretório do terminal. Não contém credencial fixa. Conexão vazia permite estudar a API sem
   banco; conexão inválida interrompe a configuração com mensagem de validação.
4. `app/database.py`: cria o engine (gerenciador de conexões) e sessões de trabalho. Cada futura
   requisição receberá sua própria sessão por `get_session`. O serviço será responsável pela
   transação de negócio; fechar a sessão libera recursos e reverte trabalho não confirmado.
5. `app/models/`: descreve tabelas e restrições com SQLAlchemy. `Base` reúne os modelos e padroniza
   nomes de restrições para facilitar manutenção. O `__init__` importa todos os modelos para o
   Alembic enxergar as tabelas.
6. `alembic/versions/0001_base_fechamentos.py`: receita versionada que realmente cria as tabelas
   quando executada num PostgreSQL. É separada dos modelos: versões antigas da migração não
   devem depender de modelos que continuarão mudando. Por isso há alguma repetição deliberada.
7. `tests/`: verifica configuração, respostas HTTP e geração de SQL. A integração PostgreSQL é
   separada e exige conexão local de testes explicitamente informada.

O fluxo atual é `requisição → rota de saúde → resposta`; na prontidão, a rota consulta o engine.
O fluxo futuro de Fechamentos acrescentará schemas (entrada/saída), services (regras/transações)
e rotas financeiras. Essas pastas não foram criadas vazias antecipadamente.

## Por que estas três tabelas

- **perfis:** identifica o nome selecionado e preserva autoria mesmo se o perfil for desativado.
  Perfil não é senha, login ou sessão autenticada.
- **fechamentos:** guarda data, Dinheiro/Pix/Cartão em centavos, autores, instantes, versão e
  exclusão lógica. O total não é salvo; será calculado. Um índice único parcial admite somente
  um registro ativo por data, preservando excluídos e permitindo recadastro com novo ID.
- **eventos_fechamento:** preserva estado anterior/posterior e autor informado das operações.
  A gravação junto do fechamento na mesma transação será implementada no serviço. Neste bloco,
  ter a tabela NÃO significa que a auditoria operacional está funcionando.

As restrições rejeitam negativos, soma insegura e exclusão sem autor/data coerentes. A soma usa
conversão NUMERIC dentro do CHECK para evitar overflow do próprio BIGINT ao validar entradas
extremas. O teto é o inteiro seguro do JavaScript; é um limite técnico, não meta de faturamento.
IDs são UUIDs gerados pela aplicação; instantes iniciais têm padrão do banco. Atualização de
autor/horário/versão será explícita no serviço, não ocorre magicamente por editar uma coluna.

## Dependências e ambiente isolado

Python >=3.12; ambiente verificado inicialmente com Python 3.14.2 no Windows.

Na raiz do repositório:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements-dev.lock
.venv\Scripts\python.exe -m pip install -e . --no-deps
```

Não precisa ativar o ambiente: chamar seu Python diretamente evita mudar a política de execução
do PowerShell. `.venv` fica fora do Git e não deve ser copiada para outro computador.

`pyproject.toml` declara dependências e ferramentas; `requirements-dev.lock` registra as versões
resolvidas desta entrega, incluindo desenvolvimento. Para atualizar dependências intencionalmente,
use `pip install -e ".[dev]"`, execute as verificações e regenere/revise o lock. O lock registra
versões, sem hashes; foi verificado neste Windows, não em todos os sistemas/Pythons.

| Ferramenta | Motivo |
| --- | --- |
| FastAPI + Uvicorn | API e servidor HTTP local |
| Pydantic Settings | Configuração por ambiente, validação e representação protegida de segredos |
| SQLAlchemy + psycopg | Modelos, sessões e comunicação com PostgreSQL |
| Alembic | Evolução versionada da estrutura do banco |
| pytest + HTTPX | Testes de regras e chamadas à aplicação sem servidor externo |
| Ruff | Conferência de erros comuns, imports e formatação |

## Abrir a API sem banco

```powershell
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- http://127.0.0.1:8000/docs — Swagger com as duas rotas de saúde.
- http://127.0.0.1:8000/openapi.json — descrição OpenAPI.
- http://127.0.0.1:8000/health — 200, `{"status":"ok"}`.
- http://127.0.0.1:8000/health/ready — 503 sem banco configurado/acessível.

`Ctrl+C` encerra. Se DATABASE_URL já estiver definida no ambiente, ela tem prioridade sobre o
arquivo. Não precisa conectar banco para consultar a documentação. Nenhuma conexão financeira
está sendo feita com o frontend neste bloco.

## PostgreSQL local com Docker

`compose.yaml` usa a imagem oficial PostgreSQL 18, porta **55432 somente em 127.0.0.1** e volume
nomeado para persistência. Usuário/senha no Compose são fictícios, exclusivamente de teste.
Não publicar este Compose como produção nem usar dados reais. O usuário de desenvolvimento da
imagem tem privilégios amplos; uma conta operacional de privilégio mínimo será necessária na implantação.

```powershell
docker compose up -d --wait
docker compose ps
Copy-Item .env.example .env
```

Se `.env` já existir, preserve-o em vez de sobrescrever. Preencha localmente:

```dotenv
DATABASE_URL=postgresql+psycopg://golfinho_dev:golfinho_somente_teste@127.0.0.1:55432/golfinho_dev
```

Então:

```powershell
.venv\Scripts\python.exe -m alembic upgrade head
.venv\Scripts\python.exe -m alembic current
.venv\Scripts\python.exe -m alembic check
```

`upgrade head` aplica migrações pendentes; `current` deve mostrar `0001 (head)`; `check` verifica
diferenças entre modelos e estrutura. Nenhum desses comandos é executado automaticamente ao
iniciar a API. Reinicie a API após mudar `.env`; `/health/ready` deve responder 200 com conexão válida.

O script `docker/init-test.sql` cria também a base separada `golfinho_test` na primeira inicialização
do volume. Scripts de inicialização não são reaplicados em volume existente. Se faltar essa base,
verifique o volume antes de executar testes; não apague volumes para tentar corrigir automaticamente.

Para parar preservando o banco: `docker compose stop`. Para voltar: `docker compose up -d --wait`.
Evite remover volumes. O volume não vai para o Git e não é backup nem sincronização entre PCs.

**Limitação encontrada neste PC em 09/11/2026:** Docker Desktop foi iniciado, mas não conseguiu
subir seu engine e reportou virtualização indisponível (`hasNoVirtualization: true`). Nenhum
container/banco foi criado. Investigar virtualização/WSL e eventual reinicialização na próxima
sessão, sem presumir que basta alterar uma opção específica. Compose validado sintaticamente;
imagem ainda não baixada e inicialização não comprovada. Não trocar PostgreSQL por SQLite para
declarar validada a migração: há JSONB, índice parcial e regras específicas de PostgreSQL.

## Verificações

```powershell
.venv\Scripts\python.exe -m pytest -q
.venv\Scripts\python.exe -m ruff check app alembic tests
.venv\Scripts\python.exe -m ruff format --check app alembic tests
.venv\Scripts\python.exe -m pip check
.venv\Scripts\python.exe -m alembic upgrade head --sql
```

O último comando gera SQL para revisão e NÃO aplica migrações. Testes sem banco não comprovam
restrições, rollback ou migração real. Nesta entrega: 12 testes sem banco aprovados; dois de
integração PostgreSQL preparados e ignorados por ausência de conexão. A biblioteca TestClient
emitia aviso de descontinuação de HTTPX em favor de HTTPX2; testes passaram, sem suprimir o aviso.

Com Docker disponível e base de teste criada, habilite explicitamente a integração:

```powershell
$env:TEST_DATABASE_URL = 'postgresql+psycopg://golfinho_dev:golfinho_somente_teste@127.0.0.1:55432/golfinho_test'
.venv\Scripts\python.exe -m pytest -q
Remove-Item Env:TEST_DATABASE_URL
```

Os testes aceitam apenas host local e base `golfinho_test`. Criam schema aleatório e executam
migração, comparação com modelos, restrições e reversão dentro de transação revertida ao final.
Não rodam contra a base operacional. São somente testes da fundação; concorrência, serviço de
auditoria, autenticação e fluxo integrado serão testados quando implementados.

## Próximo bloco e ponto de parada

Primeiro resolver PostgreSQL/Docker e executar os testes ignorados. Depois implementar o acesso
autenticado e o contexto de perfil; seguir para schemas, serviço transacional e rotas de
Fechamentos, integração com React e testes completos. Fechamentos ainda NÃO está concluído de
ponta a ponta. Não iniciar Despesas no backend antes de fechar esse fluxo.

Leia também `docs/API-FECHAMENTOS.md`, `docs/API-PROPOSTA.md` e `docs/ANDAMENTO.md` na raiz.
Esta sessão terminou na fundação para o responsável retomar a leitura e validação descansado.
