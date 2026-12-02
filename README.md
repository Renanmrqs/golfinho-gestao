# Golfinho Gestão

Aplicação web progressiva (**PWA**) de gestão financeira operacional construída para a **Peixaria Golfinho** — um pequeno comércio familiar com mais de 20 anos de atuação. Nasceu como projeto de extensão universitária e evoluiu para um produto real publicado em produção, pensado para uso rápido no celular por pessoas sem formação técnica.

![React](https://img.shields.io/badge/React-19-0a758a?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-0c253b?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0ea5e9?style=flat-square&logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python_3.12+-009688?style=flat-square&logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-1d4ed8?style=flat-square&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel_Serverless-000000?style=flat-square&logo=vercel&logoColor=white)

---

## O problema que resolve

Pequenos comércios frequentemente operam com fechamentos em papel/caderno e comunicação informal entre sócios via WhatsApp, sem adotar ERPs complexos. O **Golfinho Gestão** respeita essa rotina reduzindo o atrito operacional ao mínimo: fotografar o papel, conferir em segundos, notificar os sócios no celular e compartilhar o comprovante visual pronto no WhatsApp.

## Prévia da interface *(dados fictícios)*

<p align="center">
  <img src="docs/imagens/dashboard-desktop.png" alt="Dashboard financeiro no desktop com indicadores, barra proporcional de meios de pagamento e gráfico de evolução" width="100%" />
</p>

<p align="center">
  <img src="docs/imagens/fechamentos-mobile.png" alt="Tela mobile de Fechamentos com leitura por foto, banner PWA, histórico limpo e barra de navegação inferior" width="38%" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="docs/imagens/comprovante-whatsapp.png" alt="Comprovante diário padronizado gerado em PNG via Canvas 2D para envio no WhatsApp" width="44%" />
</p>

## Principais funcionalidades

- **Leitura inteligente por foto (IA — Gemini Flash):** captura pela câmera ou galeria com compressão local no navegador (`<= 1400 px`, sem armazenar fotos no banco), extração estruturada em lote e tela de conferência editável antes de salvar (desmarcando automaticamente datas já lançadas).
- **Comprovante padronizado em PNG e compartilhamento no WhatsApp:** geração local em **Canvas 2D** de um cartão visual limpo (nos modos *Detalhado* por Pix/Cartão/Dinheiro e *Caderno · só total*) com envio nativo via **Web Share API** no celular e fallback automático de download/link `wa.me` no desktop.
- **Notificações Web Push nativas no PWA:** implementação própria de **Web Push (RFC 8291 `aes128gcm` + VAPID ES256)** sobre `cryptography`, sem serviços pagos de terceiros, alertando os celulares da equipe sempre que um fechamento diário é salvo ou editado.
- **Experiência mobile-first e PWA instalável:** manifesto `standalone`, Service Worker sem cache de dados financeiros, banner de instalação em 1 toque no navegador mobile e barra de navegação inferior fixa (*Bottom Navigation Bar*).
- **Dashboard financeiro objetivo:** indicadores de Entradas, Saídas e Balanço simples com comparativo automático frente ao período equivalente anterior, gráfico de evolução com média de referência, divisão proporcional por meio de pagamento, alerta de contas vencidas/hoje e exportação (resumo WhatsApp, CSV PT-BR e impressão/PDF).
- **Fechamentos diários, Despesas e Contas a pagar:** valores inteiros em centavos no cliente e no servidor, unicidade por data ativa com edição direta, controle de concorrência otimista (`versao`), exclusão lógica e projeção de contas pagas em Despesas sem dupla contagem (`origem_conta_id`).
- **Auditoria transacional:** linha do tempo unificada (`/historico`) registrando criações, edições (`antes → depois`), baixas e exclusões na mesma transação do banco, com autoria por perfil operacional.
- **Segurança e acesso contínuo:** autenticação por senha compartilhada (`scrypt`), sessão renovável em cookie `HttpOnly` (`SameSite=Strict`), proteção CSRF por origem e cabeçalho próprio, seleção/troca de perfil operacional e limitação contra força bruta.
- **Backup mensal automatizado:** workflow agendado no **GitHub Actions** gerando dump completo do PostgreSQL (`.sql.gz`) e planilhas CSV prontas para Excel/Google Sheets, enviados automaticamente para o Google Drive via `rclone`.

---

## Arquitetura do monorepo

```text
golfinho-gestao/
├── .github/workflows/   # Backup mensal automatizado (PostgreSQL + CSV -> Google Drive)
├── api/index.py         # Entrada ASGI serverless do FastAPI para deploy unificado na Vercel
├── frontend/            # React 19 + TypeScript + Vite + Tailwind CSS 4 (SPA + PWA)
│   ├── public/          # manifest.webmanifest, sw.js e ícones PWA
│   ├── src/
│   │   ├── pages/       # Coordenação das telas (Dashboard, Fechamentos, Despesas, Contas, Histórico)
│   │   ├── components/  # Componentes de interface separados por domínio
│   │   ├── hooks/       # Navegação protegida, instalação PWA e notificações push
│   │   ├── services/    # Clientes HTTP tipados (API financeira, acesso, IA e push)
│   │   ├── types/       # Contratos TypeScript das entidades
│   │   └── utils/       # Regras puras (centavos, períodos, evolução, Canvas PNG, exportação)
│   └── tests/           # Suíte automatizada com node:test
├── backend/             # FastAPI + SQLAlchemy 2 + Alembic + PostgreSQL (Neon)
│   ├── app/
│   │   ├── routes/      # Endpoints HTTP versionados (/api/v1/*) e /health
│   │   ├── services/    # Regras de negócio transacionais, leitor de foto e Web Push
│   │   ├── schemas/     # Validação de contratos Pydantic
│   │   └── models/      # Modelos ORM com constraints de integridade no PostgreSQL
│   ├── alembic/         # Migrações versionadas do banco
│   └── tests/           # Testes unitários e de integração com PostgreSQL (pytest)
├── docs/                # Requisitos, contratos HTTP, convenções, deploy e backup
├── requirements.txt     # Dependências Python de produção para a Vercel
└── vercel.json          # Build estático do Vite + rewrites de /api, /health e SPA
```

### Decisões técnicas de destaque

- **Integridade financeira:** valores armazenados como inteiros em centavos e somados com verificação de limites seguros, evitando erros de ponto flutuante.
- **Atomicidade de auditoria:** toda criação, edição, baixa ou exclusão grava seu evento correspondente na mesma transação SQL.
- **Separação de responsabilidades:** páginas coordenam estado e chamadas; regras puras ficam isoladas em `utils/` e `services/`, permitindo testes rápidos sem acoplamento à UI.
- **Dependências enxutas:** gráficos, geração de comprovante PNG, Web Push, compressão de imagem e roteamento por URL implementados diretamente sobre APIs nativas da web e da biblioteca padrão/criptográfica.

---

## Documentação técnica

- [Contexto e requisitos do produto](docs/PROJETO.md) · [Convenções de código e Git](docs/CONVENCOES.md)
- [Histórico de entregas (Andamento)](docs/ANDAMENTO.md) · [Mapeamento do MVP](docs/MAPEAMENTO-MVP.md) · [Ideias de evolução](docs/IDEIAS-UPDATES.md)
- [Guia do backend e migrações](backend/README.md)
- Contratos HTTP: [Acesso](docs/API-ACESSO.md) · [Fechamentos](docs/API-FECHAMENTOS.md) · [Despesas](docs/API-DESPESAS.md) · [Contas a pagar](docs/API-CONTAS-A-PAGAR.md)
- Operação: [Publicação na Vercel + Neon](docs/DEPLOY-VERCEL.md) · [Backup automático no Google Drive](docs/BACKUP-AUTOMATICO.md)

---

## Executar localmente

Requisitos: **Node.js >= 22.12** e **Python >= 3.12**. Configure `backend/.env` a partir de `backend/.env.example` conforme [API-ACESSO.md](docs/API-ACESSO.md) (em HTTP local use `AUTH_COOKIE_SECURE=false`).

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

**Frontend (`node:test` + TypeScript + Vite):**
```powershell
cd frontend
npm.cmd test
npm.cmd run build
```

**Backend (`ruff` + `pytest`):**
```powershell
cd backend
.venv\Scripts\python.exe -m ruff check app alembic tests
.venv\Scripts\python.exe -m ruff format --check app alembic tests
.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider
```
