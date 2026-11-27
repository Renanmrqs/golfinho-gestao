# Golfinho Gestão

MVP de gestão financeira simples para a **Peixaria Golfinho**, desenvolvido como projeto de extensão universitária (Unisul / DreamShaper) e produto real para a operação familiar.

## O que o MVP entrega

- **Acesso compartilhado com autoria por perfil:** entrada por senha da instalação (`scrypt`), sessão segura em cookie `HttpOnly` (`SameSite=Strict`), seleção e troca rápida entre os quatro sócios (Renan, Jean, Vonei e Elian) e bloqueio contra força bruta.
- **Dashboard marítimo claro e direto:** faturamento registrado, despesas registradas e balanço simples (`Faturamento − despesas`, sem confundir com lucro líquido ou saldo de caixa), divisão proporcional por forma de pagamento (`Pix · Cartão · Dinheiro`), alerta automático de contas vencidas ou vencendo hoje e atalhos rápidos de período (`Hoje`, `Este mês até hoje`, `Mês anterior`).
- **Fechamentos diários:** registro de `Dinheiro + Pix + Cartão` com total calculado automaticamente, uma entrada ativa por data, abertura de edição em tentativa duplicada, controle de versão otimista e histórico auditado.
- **Despesas:** múltiplos lançamentos por data, edição (inclusive data), exclusão manual confirmada, filtro por período e soma segura em centavos.
- **Contas a pagar:** vencimentos, situações calculadas (`pendente`, `vencida`, `paga`), baixa e reversão integradas sem dupla contagem em Despesas (`origem_conta_id`).

## Arquitetura do monorepo

```text
golfinho-gestao/
├── api/index.py       # Entrada serverless do FastAPI para deploy unificado na Vercel
├── frontend/          # React 19 + TypeScript + Vite + Tailwind CSS 4
├── backend/           # FastAPI + SQLAlchemy 2 + Alembic + PostgreSQL (Neon)
├── docs/              # Contexto, contratos da API, andamento e guia de publicação
├── requirements.txt   # Dependências Python de produção para a Vercel
└── vercel.json        # Build estático do Vite + roteamento /api e /health
```

Leia a documentação detalhada em:
- [Contexto e regras do produto](docs/PROJETO.md)
- [Andamento das entregas](docs/ANDAMENTO.md) e [Mapeamento do MVP](docs/MAPEAMENTO-MVP.md)
- [Guia do backend e migrações](backend/README.md)
- Contratos HTTP: [Acesso](docs/API-ACESSO.md) · [Fechamentos](docs/API-FECHAMENTOS.md) · [Despesas](docs/API-DESPESAS.md) · [Contas a pagar](docs/API-CONTAS-A-PAGAR.md)
- [Publicação na Vercel + Neon](docs/DEPLOY-VERCEL.md)

## Executar localmente

Requisitos: **Node.js >= 22.12** e **Python >= 3.12**. Configure `backend/.env` conforme [API-ACESSO.md](docs/API-ACESSO.md) (em HTTP local use `AUTH_COOKIE_SECURE=false`).

**Terminal 1 — API FastAPI (`127.0.0.1:8000`):**
```powershell
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements-dev.lock
.venv\Scripts\python.exe -m pip install -e . --no-deps
.venv\Scripts\python.exe -m alembic upgrade head
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**Terminal 2 — Frontend Vite (`localhost:5173`):**
```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

## Verificações automatizadas

**Frontend:**
```powershell
cd frontend
npm.cmd test
npm.cmd run build
```

**Backend:**
```powershell
cd backend
.venv\Scripts\python.exe -m ruff check app alembic tests
.venv\Scripts\python.exe -m ruff format --check app alembic tests
.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider
```

## Publicar na Vercel

Siga o roteiro passo a passo em [docs/DEPLOY-VERCEL.md](docs/DEPLOY-VERCEL.md).
