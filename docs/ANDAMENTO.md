# Andamento — Golfinho Gestão

## Correção de overflow horizontal na aba Temporada mobile — 08/12/2026

Corrigido o deslocamento horizontal indevido da tela de **Temporada** em celulares (`frontend/src/pages/Temporada.tsx`, `frontend/src/components/temporada/GraficoTemporada.tsx`, `frontend/src/components/temporada/RaioXSemanaTemporada.tsx`): adicionados `min-w-0`, `grid-cols-1` e `overflow-hidden` nos containers de grid e cards para que a rolagem horizontal das colunas fique restrita apenas ao gráfico interno. Registrada também em `docs/IDEIAS-UPDATES.md` a ideia de projeção sazonal ponderada pela curva do ano anterior (para refletir os picos de Natal e Réveillon em dezembro).

Verificado nesta sessão neste PC: 52 testes automatizados do frontend (`npm.cmd --prefix frontend test`), TypeScript (`tsc -b`), build de produção Vite (`npm.cmd --prefix frontend run build`) e `git diff --check` limpo. Conferência visual em celular físico aguarda deploy na Vercel.

## Temporada na barra inferior mobile — 08/12/2026

Adicionado o atalho **Temporada** diretamente na barra de navegação inferior fixa no celular (`frontend/src/App.tsx`, `frontend/src/styles.css`), ampliando a grade de 4 para 5 colunas (`Início`, `Fechamentos`, `Despesas`, `Contas`, `Temporada`) com `min-width: 0`, `truncate` e rótulo em `10px` para evitar quebra ou overflow em telas estreitas.

Verificado nesta sessão neste PC: 52 testes automatizados do frontend (`npm.cmd --prefix frontend test`), TypeScript (`tsc -b`), build de produção Vite (`npm.cmd --prefix frontend run build`) e `git diff --check` limpo. Conferência visual em aparelho físico mobile aguarda commit, push e deploy na Vercel.

## Backup mensal migrado de rclone para Gmail SMTP + Apps Script opcional — 08/12/2026

Após início de uso real de Despesas pelo Elian e dificuldade de autenticação do `rclone` no ambiente local, o workflow de backup automático foi simplificado para funcionar 100% pelo navegador sem instalar ferramentas no PC:

- **Workflow (`.github/workflows/backup-mensal.yml`):** removida a instalação/configuração do `rclone` e substituído o envio por `smtplib` nativo do Python via `smtp.gmail.com:465` (SSL), usando os secrets `DATABASE_URL`, `BACKUP_GMAIL_USER` e `BACKUP_GMAIL_APP_PASSWORD` (com `BACKUP_EMAIL_TO` opcional em Variables). Continua gerando `golfinho-completo-AAAA-MM-DD.sql.gz` e as 3 planilhas CSV (Fechamentos, Despesas e Contas a pagar) todo dia 1º às 03:00 (Brasília) e sob demanda via `workflow_dispatch`.
- **Guia (`docs/BACKUP-AUTOMATICO.md`):** atualizado com passo a passo de Senha de App do Gmail, cadastro dos 3 Secrets no GitHub, disparo manual e mini script opcional de Google Apps Script para copiar os anexos automaticamente para `Golfinho-Gestao-Backups/AAAA-MM/` no Google Drive.

Verificado nesta sessão neste PC: validação de sintaxe YAML e do script Python embutido em `.github/workflows/backup-mensal.yml` e `git diff --check` limpo. A execução real em nuvem no GitHub Actions aguarda commit, push, cadastro dos 3 Secrets e clique em `Run workflow` pelo responsável.

## Aba Temporada, comparativo YoY, notas de clima e análise com IA — 05/12/2026

Implementada a nova visão de análise de temporada (100% focada em Vendas / Faturamento) e o comparativo ano contra ano no histórico de fechamentos, mantendo arquivos curtos e responsabilidades separadas:

- **Bloco A — Observação de clima/dia e selo YoY (`0008_fechamento_observacao.py`, `backend/app/database.py`, `models/fechamento.py`, `schemas/fechamentos.py`, `services/fechamentos.py`, `CampoObservacaoFechamento.tsx`, `FormularioFechamento.tsx`, `HistoricoFechamentos.tsx`):** adicionada coluna opcional `observacao VARCHAR(160)` em `fechamentos` com upgrade idempotente `0007 -> 0008` na conexão; chips rápidos de 1 toque (`Chuva`, `Sol / movimento`, `Feriado`, `Faltou mercadoria`) + nota opcional no formulário; selo discreto no Histórico comparando com a mesma data do ano anterior (ex.: `↗ +22% vs 05/12/25 · Sex`, exibindo o dia da semana anterior quando diferente).
- **Bloco B — Aba Temporada (`/temporada`, `utils/temporada.ts`, `pages/Temporada.tsx`, `CabecalhoTemporada.tsx`, `CardRitmoTemporada.tsx`, `GraficoTemporada.tsx`, `RaioXSemanaTemporada.tsx`, `rotas.ts`, `Icon.tsx`, `App.tsx`):** recortes `Dezembro`, `Temporada (Dez–Mar)`, `Janeiro`, `Fevereiro` e `Março`, comparação justa até hoje (`01..hoje` vs `01..hoje` do ano anterior), barra de meta rumo ao total fechado do ano anterior, projeção de ritmo (*run-rate* com mínimo de 3 dias), comparativo separado de **Fins de semana vs Dias úteis**, gráfico comparativo clicável e raio-X por dia da semana.
- **Bloco C — Análise detalhada com IA sob demanda (`backend/app/schemas/analise_temporada.py`, `backend/app/services/analise_temporada.py`, `POST /api/v1/ia/analisar-temporada`, `CardAnaliseIaTemporada.tsx`, `leitorFotoApi.ts`):** resumo automático instantâneo (3 frases exatas) + botão opcional `Gerar análise detalhada com IA` enviando métricas agregadas, notas de clima dos dias e contexto livre opcional da temporada (ex.: verão chuvoso / El Niño) ao Gemini Flash.

Verificado nesta sessão neste PC: 50 testes automatizados do frontend (`npm.cmd --prefix frontend test`, incluindo o novo `tests/temporada.test.mjs`), TypeScript (`tsc -b`), build de produção Vite (`npm.cmd --prefix frontend run build`), Ruff (`check` e `format --check`) nos 9 arquivos Python alterados, validação isolada do backend (`CriarFechamento` com `observacao` e `_montar_prompt_temporada`) e `git diff --check` limpo. `pytest` completo do backend segue bloqueado neste PC pela ausência de `cryptography` no `.venv`; conferência visual no celular e execução da migração `0008` no Neon aguardam commit, push e redeploy na Vercel.

## Leitura por foto com contexto/lote e Despesas por mês — 05/12/2026

Entregues melhorias diretas após o cadastro real do histórico completo de dezembro/2025 pelo responsável:

- **Contexto opcional e ajuste em lote na leitura por foto (`backend/app/schemas/leitor_foto.py`, `backend/app/services/leitor_foto.py`, `frontend/src/services/leitorFotoApi.ts`, `frontend/src/utils/datasLote.ts`, `PainelDicaFotoIa.tsx`, `BarraAjusteLoteFoto.tsx`, `ItemConferenciaFechamento.tsx`, `ImportarFotoFechamentos.tsx`, `ImportarFotoDespesas.tsx`):** `POST /api/v1/ia/ler-foto` agora aceita `mes_referencia` (`AAAA-MM`) e `contexto` (até 240 caracteres) opcionais para orientar o Gemini antes de ler a folha; na conferência, foi adicionada uma barra de ajuste em lote (`Trocar ano de todos` e `Aplicar mês/ano em todos`) que preserva o dia de cada linha com ajuste seguro de fim de mês/ano bissexto e revalida automaticamente datas livres em Fechamentos. Painel de dica, barra em lote e linha editável de Fechamentos foram extraídos em componentes dedicados para eliminar duplicação e reduzir o tamanho dos arquivos coordenadores.
- **Despesas por mês (`0007_despesas_apenas_mes.py`, `backend/app/database.py`, `models/despesa.py`, `schemas/despesas.py`, `services/despesas.py`, `types/despesas.ts`, `services/despesasApi.ts`, `FormularioDespesa.tsx`, `Despesas.tsx`, `HistoricoDespesas.tsx`, `ConfirmarExclusaoDespesa.tsx`, `utils/historico.ts`, `utils/exportacaoDashboard.ts`):** adicionada a flag `apenas_mes` com constraint `ck_despesas_apenas_mes_dia_primeiro` e atualização idempotente automática `0006 -> 0007` na conexão; formulário manual agora inicia em `Mês da despesa` (com alternância discreta para `Informar dia exato`) e mantém o último mês salvo para digitar vários lançamentos em sequência; histórico de Despesas passou a agrupar lançamentos por mês com total mensal e exibir `Dez/2025 · Só mês` (refletido na auditoria e no CSV).

Verificado nesta sessão neste PC: 47 testes automatizados do frontend (`npm.cmd --prefix frontend test`, incluindo novo `tests/datas-lote.test.mjs`), TypeScript (`tsc -b`), build de produção Vite (`npm.cmd --prefix frontend run build`), Ruff (`check` e `format --check`) nos 8 arquivos Python alterados, validação isolada do schema `CriarDespesa` e do prompt de `leitor_foto.py`, e `git diff --check` limpo. `pytest` completo do backend segue bloqueado neste PC pela ausência de `cryptography` no `.venv`; conferência visual em navegador/celular e execução da migração `0007` no Neon aguardam commit, push e redeploy na Vercel.

## Correção de erro ASGI na Vercel (telemetria nativa do FastAPI) — 04/12/2026

Corrigida falha global (`Exception in ASGI application` / `TypeError: get_logger() takes 1 positional argument...`) em todas as rotas da API na Vercel causada pelo conflito entre a telemetria nativa das versões recentes do FastAPI (`0.142+`) e o `opentelemetry` presente no runtime Python da Vercel:

- **Backend (`backend/app/main.py`):** desativada explicitamente a telemetria nativa na criação da instância `FastAPI(..., telemetry={"tracing": False, "metrics": False, "logs": False, "operation_spans": False})`, fazendo o middleware interno pular qualquer chamada ao OpenTelemetry.
- **Dependências (`requirements.txt`, `backend/pyproject.toml`):** travada a faixa do FastAPI em `fastapi>=0.162,<0.163` para garantir a existência do parâmetro `telemetry` e evitar quebras inesperadas em futuros deploys.

Verificado nesta sessão neste PC: `git pull --ff-only` atualizado, Ruff (`check` e `format --check`) em `backend/app/main.py` aprovados, validação isolada do parâmetro `telemetry` com `TestClient` no FastAPI `0.162.2` aprovada e `git diff --check` limpo. `pytest` completo do backend segue bloqueado neste PC pela ausência de `cryptography` no `.venv` local; validação definitiva em produção aguarda commit, push e redeploy na Vercel.

## Redesign do Dashboard, Fechamentos e Cards PNG para WhatsApp — 04/12/2026

Aplicada a nova experiência visual inspirada em apps bancários simples (foco em leitura rápida e uso em celular para toda a família):

- **Bloco 1 — Novo Dashboard (`PainelTopoDashboard.tsx`, `ResumoFrasesDashboard.tsx`, `IndicadoresDashboard.tsx`, `LancamentosRecentes.tsx`, `Dashboard.tsx`, `utils/periodo.ts`, `Icon.tsx`):** cabeçalho azul-marinho com botão de privacidade (olhinho), pílulas `Hoje`, `Ontem` (novo atalho em `periodoRapido`), `7 dias` e `Este mês` (padrão ao abrir), faturamento em destaque, fileira de ações circulares (`Fechar caixa`, `Card Zap`, `Wi-Fi`, `Despesa`), faixa adaptativa de Despesas/Balanço (exibida apenas quando há despesas no período), frases diretas em português com gráfico recolhido atrás de `Ver gráfico` e `Últimos fechamentos` enxuto.
- **Bloco 2 — Nova tela de Fechamentos (`ImportarFotoFechamentos.tsx`, `HistoricoFechamentos.tsx`):** topo azul-marinho focado em `Tirar foto do fechamento` (+ galeria e digitação manual) e histórico agrupado por mês com total mensal, quadradinho da data (`dia`/`dia da semana`), badge `Zap ↗` e resumo de Pix/Cartão/Dinheiro.
- **Bloco 3 — Cards PNG do WhatsApp (`compartilharFechamento.ts`, `ModalCompartilharPeriodo.tsx`, `Dashboard.tsx`):** atualizada a arte do comprovante diário em Canvas 2D com a nova logo do golfinho e paleta azul-marinho/turquesa, e criado o `ModalCompartilharPeriodo` acionado pelo botão `Card Zap` do Dashboard para gerar e enviar a imagem do período selecionado.

- **Acabamento mobile fiel ao mockup (`App.tsx`, `styles.css`, `AlertaContasDashboard.tsx`, `AcoesExportacaoDashboard.tsx`, `LancamentosRecentes.tsx`, `ControleNotificacoesPush.tsx`, `Fechamentos.tsx`):** menu mobile convertido em drawer branco sobreposto (`fixed inset-0 z-50`), removido alerta `"Contas em dia"` quando sem pendências, removido botão duplicado de WhatsApp no rodapé e footer/voltar redundantes no celular, barra inferior limpa sem caixa azulada na aba ativa, faixa de notificações rente ao layout e selo `Zap ↗` explícito em `Últimos fechamentos`.

Verificado nesta sessão neste PC: 44 testes automatizados do frontend (`npm.cmd --prefix frontend test`, incluindo o novo atalho `ontem`), TypeScript (`tsc -b`), build de produção do Vite (`npm.cmd --prefix frontend run build`), conferência visual com screenshots reais em Chrome headless mobile e `git diff --check` aprovados.

## Logo do golfinho (Arco Limpo) no PWA, notificações e interface — 04/12/2026

Corrigida a exibição do ícone de notificação Web Push na tela de bloqueio/barra de status e atualizada a identidade visual do app com o novo símbolo geométrico do golfinho (**Arco Limpo**):

- **Notificação Android e ativos PWA (`frontend/public/badge-96.png`, `frontend/public/icon.svg`, `frontend/public/icon-192.png`, `frontend/public/icon-512.png`, `frontend/public/icon-maskable-512.png`, `frontend/public/apple-touch-icon.png`, `frontend/public/sw.js`):** criado `badge-96.png` monocromático branco sobre fundo 100% transparente (evitando o quadrado branco chapado no Android) e atualizado `sw.js` para usar `badge: '/badge-96.png'`; regerados todos os ícones do PWA e `apple-touch-icon.png` (iOS) com o novo golfinho geométrico.
- **Interface (`frontend/src/components/LogoGolfinho.tsx`, `frontend/src/App.tsx`, `frontend/src/components/acesso/TelaAcesso.tsx`):** criado componente `LogoGolfinho` e aplicada a nova marca no topo da sidebar e na tela de acesso/seleção de perfil.
- **Backlog (`docs/IDEIAS-UPDATES.md`):** registrada a ideia futura de aba de posts para Instagram (Fase 1 com templates PNG + IA sem burocracia; Fase 2 com Meta Graph API).
- **Correção anterior no mesmo dia (commit `0cab7bf`):** removida duplicação do prefixo `/api/v1/` em `frontend/src/services/wifiApi.ts` e reforçado o teste de URL em `frontend/tests/wifi-qr.test.mjs`.

Verificado nesta sessão neste PC: 44 testes automatizados do frontend (`npm.cmd --prefix frontend test`), TypeScript (`tsc -b`), build de produção do Vite (`npm.cmd --prefix frontend run build`), inspeção visual dos PNGs + validação de canal alfa (`RGBA 0,0,0,0` no fundo de `badge-96.png`) e `git diff --check` aprovados. Conferência visual em aparelho físico Android/iOS (notificação com tela bloqueada) aguarda commit, push e deploy na Vercel.

## Botão de Wi-Fi com QR Code, senha e plaquinha PNG no Dashboard — 03/12/2026

Adicionado atalho **Wi-Fi** no topo do Dashboard para facilitar a conexão de clientes na hora do pagamento por Pix, sem expor credenciais no código ou no Git:

- **Backend autenticado (`backend/app/config.py`, `backend/app/routes/wifi.py`, `backend/app/main.py`, `backend/.env.example`, `backend/tests/test_wifi.py`):** novas variáveis opcionais `WIFI_SSID` e `WIFI_SENHA` e rota `GET /api/v1/wifi` protegida por `perfil_autorizado` (retornando `configurado: false` quando ausentes e `ssid`/`senha` quando configuradas, sempre com `Cache-Control: no-store`).
- **Frontend (`frontend/src/utils/wifiQr.ts`, `frontend/src/services/wifiApi.ts`, `frontend/src/components/dashboard/ModalWifiLoja.tsx`, `frontend/src/components/Icon.tsx`, `frontend/src/pages/Dashboard.tsx`, `frontend/tests/wifi-qr.test.mjs`):** adicionada dependência `qrcode` (+ `@types/qrcode`), botão `Wi-Fi` nas ações rápidas do Dashboard e modal com QR Code padrão WPA (`WIFI:T:WPA;S:...;P:...;;`), nome da rede e senha em destaque, botão `Copiar senha` e botão `Baixar plaquinha (PNG)` desenhada em Canvas 2D (`wifi-peixaria-golfinho.png`).

Verificado nesta sessão neste PC: 44 testes automatizados do frontend (`npm.cmd --prefix frontend test`) aprovados, TypeScript (`tsc -b`) e build Vite (`npm.cmd --prefix frontend run build`) aprovados, Ruff (`check` e `format --check`) nos 4 arquivos Python alterados aprovados e `git diff --check` limpo. `pytest` do backend não pôde ser concluído neste PC porque o `.venv` local ainda não tem `cryptography` instalado (dependência do bloco anterior de Web Push). Conferência visual em celular físico e leitura real do QR Code aguardam configuração de `WIFI_SSID` e `WIFI_SENHA` na Vercel após publicação.

## Envio no WhatsApp somente com imagem PNG (sem texto duplicado) — 03/12/2026

Ajustado o compartilhamento de fechamento diário pelo botão principal `Enviar no WhatsApp` após feedback de uso real (evitando que o WhatsApp cole o resumo escrito como legenda duplicada abaixo da imagem):

- **Compartilhamento nativo (`frontend/src/utils/compartilharFechamento.ts`, `frontend/src/components/fechamentos/ModalCompartilharFechamento.tsx`):** `compartilharImagemFechamento` passou a enviar apenas `{ files: [arquivo] }` via Web Share API (`navigator.share`), sem os campos `text` e `title`. O botão secundário `Abrir resumo em texto` foi preservado como fallback manual/computador.
- **Teste automatizado (`frontend/tests/compartilhar-fechamento.test.mjs`):** adicionado teste garantindo que `navigator.share` recebe exclusivamente `{ files: [arquivo] }`, sem propriedades `text` ou `title`.

Verificado nesta sessão neste PC: `git status --short --branch` limpo antes das alterações (`git pull --ff-only` não confirmado sem acesso à rede/permissão no sandbox), 42 testes automatizados do frontend (`npm.cmd --prefix frontend test`) aprovados e build TypeScript/Vite (`npm.cmd --prefix frontend run build`) executado. Conferência visual em celular físico permanece pendente após publicação.

## Banner visível de instalação PWA no navegador mobile — 01/12/2026

Exposto o fluxo de instalação PWA fora do menu recolhido no celular para facilitar a instalação em 1 toque por quem acessa pelo navegador:

- **Banner mobile (`BannerInstalacaoPwa.tsx`, `useInstalacaoPwa.ts`, `App.tsx`):** quando o acesso ocorre pelo navegador mobile (fora do modo `standalone`) e o aparelho suporta instalação (`beforeinstallprompt` no Android/Chrome ou dica orientada no Safari/iOS), exibe no topo do `<main>` um banner compacto com `Instalar app` (ou `Como instalar` no iOS) e `Agora não` (dispensa na sessão via `sessionStorage`). Quando aberto pelo ícone instalado na tela inicial (`display-mode: standalone`), o banner não é exibido.

Verificado nesta sessão neste PC: 41 testes automatizados do frontend (`npm.cmd test`), TypeScript (`tsc -b`), build de produção do Vite (`npm.cmd run build`) e `git diff --check` aprovados.

## Barra de navegação inferior no celular e comprovante nos últimos fechamentos do Dashboard — 01/12/2026

Aplicados dois ajustes de usabilidade mobile após teste em aparelho real:

- **Comprovante direto no Dashboard (`LancamentosRecentes.tsx`, `Dashboard.tsx`, `App.tsx`):** tocar em qualquer dia na lista `Últimos fechamentos` do Dashboard abre o mesmo comprovante padronizado em imagem (`ModalCompartilharFechamento`) para conferência rápida e envio no WhatsApp, preservando o botão `Editar` discreto ao lado.
- **Barra de navegação inferior fixa no celular (`App.tsx`, `styles.css`):** adicionada *Bottom Navigation Bar* (`lg:hidden`) com os 4 destinos principais (`Início`, `Fechamentos`, `Despesas` e `Contas`) sempre visíveis e ao alcance do polegar, com suporte a `env(safe-area-inset-bottom)` e espaçamento inferior no `<main>` para evitar sobreposição. O botão `Menu` no topo permanece para itens secundários (`Histórico` e instalação do app).

Verificado nesta sessão neste PC: 41 testes automatizados do frontend (`npm.cmd test`), TypeScript (`tsc -b`), build de produção do Vite (`npm.cmd run build`) e `git diff --check` aprovados.

## Enxugamento visual de Fechamentos e Dashboard para uso mais simples — 01/12/2026

Simplificada a hierarquia visual das telas principais para reduzir excesso de containers empilhados e facilitar o uso por pessoas menos habituadas a aplicativos:

- **Banner de ativação de notificações (`ControleNotificacoesPush.tsx`, `Fechamentos.tsx`):** sem alterar o funcionamento das notificações Web Push, o aviso de ativação no topo ficou mais compacto e sutil quando inativo e sai do topo assim que ativado, passando para uma linha discreta no rodapé (`Testar alerta` e `Desativar`).
- **Fechamento por foto como fluxo principal (`ImportarFotoFechamentos.tsx`, `Fechamentos.tsx`):** destaque para `Tirar foto` e `Escolher da galeria` no topo; o formulário de digitação manual fica recolhido por padrão atrás do link `Prefere digitar os valores manualmente?` e abre automaticamente ao clicar em `Editar` no histórico ou ao vir de um registro selecionado no Dashboard.
- **Histórico em lista limpa (`HistoricoFechamentos.tsx`, `ModalCompartilharFechamento.tsx`):** removidos os cards aninhados em favor de linhas separadas por divisória leve destacando Data + Total e o botão `WhatsApp`, com `Editar`/`Excluir` mais discretos, filtro `De / Até` recolhido atrás de `Filtrar por data` e toque direto sobre o dia abrindo a imagem padronizada para conferência rápida (com opção de enviar no WhatsApp).
- **Dashboard enxuto (`FiltroPeriodoDashboard.tsx`, `AcoesExportacaoDashboard.tsx`):** atalhos diretos de período na frente e datas manuais recolhidas atrás de `Escolher outras datas`; botão `Copiar resumo (WhatsApp)` em destaque e `Baixar planilha (CSV)` / `Imprimir / Salvar PDF` agrupados em `Mais opções`.

Verificado nesta sessão neste PC: 41 testes automatizados do frontend (`npm.cmd test`), TypeScript (`tsc -b`), build de produção do Vite (`npm.cmd run build`) e `git diff --check` aprovados.

## Comprovante padronizado em imagem (PNG) e envio para WhatsApp em Fechamentos — 01/12/2026

Repositório conferido com `git status --short --branch` limpo na `main` (atualização com o remoto via `git pull --ff-only` não confirmada sem acesso à rede neste ambiente). Implementado o compartilhamento visual padronizado de fechamentos diários sem dependência de API externa do WhatsApp:

- **Geração local de imagem PNG e compartilhamento (`frontend/src/utils/compartilharFechamento.ts`):** desenha em Canvas 2D um comprovante padronizado da Peixaria Golfinho (`900x1040 px`) com dia da semana e data em UTC, detalhamento por canal (`Pix`, `Cartão`, `Dinheiro` + barra proporcional) ou aviso explícito de **`REGISTRO DE CADERNO · SÓ TOTAL`** quando `apenasTotal` estiver ativo, destaque do total do dia e autoria no rodapé. Aciona a Web Share API nativa (`navigator.share` com arquivo PNG) no celular, com fallback automático para download do PNG e link `wa.me` com resumo em texto no computador.
- **Prévia modal e integração nas telas (`ModalCompartilharFechamento.tsx`, `Fechamentos.tsx`, `FormularioFechamento.tsx`, `ImportarFotoFechamentos.tsx`, `HistoricoFechamentos.tsx`, `Icon.tsx`, `styles.css`):** abre automaticamente a prévia da imagem pronta para envio ao salvar pelo formulário ou ao importar 1 fechamento pela leitura por foto, além de adicionar o botão `WhatsApp` em cada registro do histórico.
- **Testes automatizados (`frontend/tests/compartilhar-fechamento.test.mjs`):** cobertura para formatação de data/dia da semana, nome do arquivo PNG, resumo de texto nos modos detalhado e caderno e montagem de URL `wa.me`.

Verificado nesta sessão neste PC: 41 testes automatizados do frontend (`npm.cmd test`), checagem TypeScript (`tsc -b`), build de produção do Vite (`npm.cmd run build`) e `git diff --check` aprovados. Compartilhamento nativo no celular (`navigator.share` com PNG) ainda aguarda conferência em aparelho físico após publicação.

## Gráfico de faturamento enxuto e backup mensal automático no Google Drive — 01/12/2026

Repositório conferido com `git status --short --branch` (preservando alterações locais em `docs/PROJETO.md` e `docs/MAPEAMENTO-MVP.md`) e `git fetch origin` confirmando `HEAD` sincronizado com `origin/main` (`0 0`). Entregues duas melhorias pedidas pelo responsável após uso real em produção:

- **Gráfico de faturamento focado em Entradas (`frontend/src/utils/evolucaoDashboard.ts`, `frontend/src/components/dashboard/EvolucaoDashboard.tsx`, `frontend/tests/dashboard.test.mjs`):** removidas colunas vazias de dias/meses sem fechamento e a série de Saídas do gráfico (eliminando buracos em branco no período), corrigida a sobreposição do rótulo do eixo Y sobre as barras com coluna dedicada à esquerda, e adicionada referência visual da média por dia/mês (`mediaCentavos`) com linha tracejada e comparativo percentual ao tocar em cada coluna.
- **Backup mensal agendado via GitHub Actions para o Google Drive (`.github/workflows/backup-mensal.yml`, `docs/BACKUP-AUTOMATICO.md`):** workflow agendado para todo dia 1º às 03:00 (horário de Brasília) e executável sob demanda (`workflow_dispatch`), gerando dump completo do Neon (`golfinho-completo-AAAA-MM-DD.sql.gz` via `postgres:18-alpine`) e planilhas CSV prontas para Excel/Google Sheets (`fechamentos`, `despesas` e `contas-pagar` com BOM UTF-8 e separador `;`), enviando direto para o Google Drive via `rclone` sem expor dados em artefatos do GitHub. Requer apenas configurar os Secrets `DATABASE_URL` e `RCLONE_CONFIG_GDRIVE` no GitHub conforme o guia.

Verificado nesta sessão neste PC: 37 testes automatizados do frontend (`npm.cmd test`), TypeScript (`tsc -b`), build de produção do Vite (`npm.cmd run build`) e `git diff --check` aprovados. Workflow do GitHub Actions ainda não executado em nuvem (aguarda configuração dos 2 Secrets no GitHub pelo responsável).

## Edição e detalhamento de fechamentos no modo Só o total e na leitura por foto — 29/11/2026

Repositório conferido com `git status --short --branch` limpo e `git pull --ff-only` atualizado. Corrigidos os pontos relatados pelo responsável ao testar a leitura por foto e a edição de fechamentos registrados como `"Só o total (caderno)"`:

- **Leitura por foto (`backend/app/services/leitor_foto.py`, `backend/tests/test_leitor_foto.py`):** instrução ao Gemini ajustada para reconhecer meios de pagamento separados mesmo quando nem todos os três canais aparecem no papel (ex.: apenas Pix e Cartão, sem Dinheiro, ou Crédito + Débito somados em Cartão), além de conversão automática para detalhado quando a resposta traz parcelas de Pix/Cartão compatíveis com o total.
- **Conferência editável da foto (`frontend/src/components/fechamentos/ImportarFotoFechamentos.tsx`):** adicionados rótulos explícitos (`Data`, `Dinheiro (R$)`, `Pix (R$)` e `Cartão (R$)`) para identificar claramente os três valores na conferência, remarcação automática do item ao trocar a data para um dia livre (habilitando `Confirmar e salvar` quando a foto caía numa data já cadastrada) e botão `Detalhar Pix/Cartão/Dinheiro` / `Usar só o total` antes de salvar (tratando canais em branco como `R$ 0,00`).
- **Edição de fechamentos salvos e auditoria (`frontend/src/components/fechamentos/FormularioFechamento.tsx`, `frontend/src/utils/historico.ts`):** corrigida a ausência de foco e rolagem automática ao clicar em `Editar` num fechamento `Só o total` (antes apenas `#dinheiro` recebia foco, deixando a tela parada no histórico quando `#total-unico` estava ativo); liberado o salvamento no modo `Detalhado` sem obrigar digitar `0` nos canais não usados (basta preencher ao menos um canal); exibido aviso com o total anterior do caderno ao converter para detalhado e registrado o detalhamento na linha do tempo de `Histórico`. A constraint `ck_fechamentos_apenas_total_sem_parcelas` no PostgreSQL já permite a conversão normalmente ao enviar `apenas_total: false`.

Verificado nesta sessão neste PC: Ruff (`check` e `format --check`) aprovados, 31 testes sem banco do backend aprovados (`15` de PostgreSQL ignorados por ausência de `backend/.env` local), 37 testes automatizados do frontend aprovados, TypeScript (`tsc -b`), build de produção do Vite e `git diff --check` limpos.

## Piloto de notificações Web Push para Fechamentos — 28/11/2026

Implementado piloto funcional de notificações nativas no celular (Web Push RFC 8291 `aes128gcm` + VAPID ES256 sobre `cryptography`, sem serviços pagos ou variáveis manuais extras):

- **Backend (`models/notificacao_push.py`, migração `0006`, `services/webpush.py`, `services/notificacoes.py`, `routes/notificacoes.py`):** geração e persistência automática do par de chaves VAPID na tabela `configuracao_push` (atualizando bases `0005` para `0006` automaticamente na primeira conexão), cadastro/remoção de aparelhos em `inscricoes_push`, bloqueio anti-SSRF de endpoints privados, limpeza automática de inscrições expiradas (`404`/`410`), rota de teste individual e disparo em `POST/PUT /api/v1/fechamentos` (controlável por `notificar=true|false`, padrão `true`).
- **Frontend e Service Worker (`public/sw.js`, `services/notificacoesApi.ts`, `hooks/useNotificacoesPush.ts`, `ControleNotificacoesPush.tsx`):** exibição de notificação nativa em segundo plano no celular com abertura direta em `/fechamentos` ao tocar, cartão de controle em Fechamentos com botões `Ativar neste celular`, `Testar alerta agora` e `Desativar`, e opção marcada por padrão `Enviar notificação deste fechamento nos celulares da equipe` no formulário (e desmarcada automaticamente na leitura por foto quando há múltiplas datas históricas).

Verificados neste PC: Ruff (formatação e lint), `pytest` (incluindo descriptografia ponta a ponta RFC 8291 em `test_notificacoes.py`), 37 testes do frontend e build de produção do Vite.

## Liberação da edição de data em Fechamentos e registro de ideias futuras — 28/11/2026

Após teste real da leitura por foto em produção pelo responsável, foi liberada a edição da data de um fechamento já salvo (`PUT /api/v1/fechamentos/{id}` aceitando `data` com proteção de conflito `409` no índice único `uq_fechamentos_data_ativa`, campo de data habilitado em `FormularioFechamento.tsx` e resumo de troca de data em `utils/historico.ts`). Verificados Ruff, `pytest`, 36 testes do frontend e build Vite de produção.

Registradas também em `PROJETO.md` e `MAPEAMENTO-MVP.md` (sem alterar código da aplicação, aguardando período de testes reais) as próximas ideias do responsável: **notificações Web Push no PWA** quando alguém salvar um fechamento diário (avisando nos celulares dos quatro integrantes), simplificação dos filtros/ações do Dashboard para os sócios mais velhos e preparação futura de *white-label* comercial.

## Histórico de auditoria, modo Só o total e leitura por foto com IA (Blocos 5 e 6) — 28/11/2026

Concluídos os Blocos 5 e 6 de evolução do produto:

- **Histórico de alterações e autoria (`GET /api/v1/historico`, `pages/Historico.tsx`, `utils/historico.ts`):** nova rota autenticada unificando `eventos_fechamento`, `eventos_despesa` e `eventos_conta_pagar` com nome do perfil responsável e filtro por módulo; nova página `/historico` na barra lateral exibindo criações, edições (`antes → depois`), baixas e exclusões; autoria exibida diretamente nos itens de Fechamentos, Despesas e Contas (`Por Elian · editado por ...`).
- **Fechamentos com modo `"Só o total (caderno)"` (migração `0005`, `models/fechamento.py`, `FormularioFechamento.tsx`, `resumoDashboard.ts`):** flag `apenas_total` com restrição de banco (`pix = 0` e `cartao = 0`), atualização automática idempotente de bases em `0004` para `0005` na primeira conexão, seletor no formulário e contabilização integral no faturamento/evolução sem distorcer a barra proporcional de meios de pagamento.
- **Leitura por foto via Gemini Flash (`POST /api/v1/ia/ler-foto`, `services/leitor_foto.py`, `ImportarFotoDespesas.tsx`, `ImportarFotoFechamentos.tsx`):** compressão local da foto em JPEG no navegador (`<= 1400 px`), extração estruturada via `GEMINI_API_KEY` no servidor (sem persistir imagens no banco) e tela de conferência editável em lote antes de salvar (desmarcando automaticamente datas já ocupadas em Fechamentos).

Verificado nesta sessão neste PC: Ruff check/format aprovados, 26 testes sem banco do backend aprovados (incluindo migração `0005`, rota de histórico e mock da API Gemini; 15 de PostgreSQL ignorados sem `.env` local), 36 testes automatizados do frontend aprovados, TypeScript (`tsc -b`), build Vite de produção e `git diff --check` limpos.

## Busca rápida em Despesas e exportação do período no Dashboard (Bloco 4) — 28/11/2026

Descartada a inclusão de categorias obrigatórias em Despesas para manter o cadastro rápido na rotina operacional do Elian (primo responsável pela administração, sendo o pai e o tio os sócios). Entregues no lugar as melhorias diretas de consulta e compartilhamento:

- **Busca instantânea em Despesas (`utils/exportacaoDashboard.ts`, `HistoricoDespesas.tsx`):** filtro por descrição insensível a acentos e maiúsculas, preservado durante a sessão de navegação e integrado ao contador e à soma filtrada, sem adicionar campos ao formulário de cadastro.
- **Exportação e compartilhamento no Dashboard (`components/dashboard/AcoesExportacaoDashboard.tsx`, `pages/Dashboard.tsx`, `styles.css`):** botão `Copiar resumo (WhatsApp)` com texto pronto para enviar aos sócios, `Baixar planilha (CSV)` com BOM UTF-8, separador `;` (Excel PT-BR) e proteção contra injeção de fórmulas, além de `Imprimir / Salvar PDF` com folha `@media print` limpa.
- **Proteção de idioma (`frontend/index.html`):** adicionados `translate="no"` e `<meta name="google" content="notranslate" />` para evitar traduções automáticas incorretas pelo navegador.

Verificado nesta sessão neste PC: 32 testes automatizados do frontend aprovados (incluindo `tests/exportacao.test.mjs`), TypeScript (`tsc -b`), build de produção do Vite e `git diff --check` aprovados.

## Gráfico de evolução e comparativo de período no Dashboard (Bloco 3) — 28/11/2026

Implementado o Bloco 3 de evolução pós-MVP para devolver leitura analítica imediata sobre Fechamentos e Despesas sem adicionar bibliotecas externas:

- **Período anterior e atalho semanal (`utils/periodo.ts`, `FiltroPeriodoDashboard.tsx`):** adicionado atalho `Últimos 7 dias` e cálculo determinístico em UTC do período equivalente anterior (`dia anterior` para 1 dia, `mês fechado anterior` para meses completos, `mesma faixa de dias do mês anterior` para acumulado do mês e `N dias imediatamente anteriores` para demais intervalos).
- **Comparativo nos cartões principais (`utils/evolucaoDashboard.ts`, `IndicadoresDashboard.tsx`):** exibição de variação percentual e valor de referência nas Entradas e Saídas (com semântica invertida nas Saídas: queda em verde, alta em âmbar, e proteção contra divisão por zero) e variação em reais no Balanço simples.
- **Gráfico interativo de evolução (`components/dashboard/EvolucaoDashboard.tsx`, `pages/Dashboard.tsx`):** gráfico responsivo de colunas pareadas (`Entradas` vs. `Saídas`) que alterna automaticamente entre visão diária (até 35 dias, preenchendo dias sem movimento com zero) e visão mensal (até 12 meses), com seleção por toque/teclado para inspecionar valores exatos, destaque do pico de entradas e visão comparativa direta quando filtrado um único dia.
- **Planejamento registrado (`docs/PROJETO.md`, `docs/MAPEAMENTO-MVP.md`):** documentada a prioridade operacional em Fechamentos + Despesas (junto ao Elian) e anotada no Bloco 6 a proposta de leitura inteligente por foto de despesas/fechamentos em papel via Gemini Flash com revisão humana em lote.

Verificado nesta sessão neste PC: 29 testes automatizados do frontend aprovados (incluindo 3 novos blocos de testes em `tests/dashboard.test.mjs`), TypeScript (`tsc -b`), build de produção do Vite e `git diff --check` aprovados.

## Acabamento de produção, PWA instalável, URLs e sessão contínua — 28/11/2026

Repositório sincronizado neste PC com `git pull --ff-only` (`60b374b..2f3398e`). Entregues os Blocos 1 e 2 de evolução pós-MVP para remover avisos fixos de protótipo em produção, habilitar instalação como aplicativo no celular (PWA), sincronizar a navegação com a URL e simplificar o acesso contínuo nos celulares:

- **Visual de produto final (`App.tsx`, `TelaAcesso.tsx`):** removidos em produção o banner fixo de dados fictícios e o selo `Desenvolvimento` (exibido apenas em `import.meta.env.DEV` como `Ambiente local`); adicionada ação `Mostrar senha / Ocultar` na tela de acesso; rodapé da sidebar atualizado para `Golfinho Gestão · v1.0`.
- **PWA instalável (`public/manifest.webmanifest`, `public/sw.js`, ícones PNG/SVG, `index.html`, `main.tsx`, `hooks/useInstalacaoPwa.ts`):** manifesto `standalone` em `pt-BR`, ícones `192x192`, `512x512` (normal e `maskable`) e `apple-touch-icon.png`, meta tags mobile/iOS, Service Worker enxuto em produção sem cachear dados financeiros (`/api/*`) e botão `Instalar no celular` na navegação quando disponível (com instrução para Safari/iOS).
- **Navegação com URL e botão Voltar (`utils/rotas.ts`, `App.tsx`, `vercel.json`):** sincronização de `/`, `/fechamentos`, `/despesas` e `/contas` via History API (`pushState` / `popstate`), preservando a confirmação de descarte de formulários alterados ao usar o botão Voltar e permitindo recarregar diretamente nas rotas na Vercel.
- **Acesso simples e sessão contínua de 365 dias (`backend/app/senhas.py`, `config.py`, `services/acesso.py`, `routes/acesso.py`, `frontend/src/services/acessoApi.ts`):** senha permitida a partir de 6 caracteres; sessão padrão ampliada de 30 para 365 dias com renovação automática do banco e do cookie em `GET /api/v1/acesso/sessao` após 1 dia de uso; bloqueio de tentativas suavizado de 5 erros/15 min para 10 erros seguidos em 1 minuto (`Retry-After: 60`), limpando falhas anteriores ao acertar a senha.

Verificado nesta sessão neste PC: 26 testes automatizados do frontend aprovados, TypeScript (`tsc -b`) e build de produção do Vite aprovados, Ruff check/format aprovados, 22 testes sem banco do backend aprovados (`14` de PostgreSQL ignorados por ausência de `backend/.env` local) e `git diff --check` limpo.

## Publicação concluída na Vercel e apresentação familiar — 27/11/2026

Aplicação publicada e verificada em produção HTTPS na Vercel
(`https://golfinho-gestao.vercel.app`) com frontend Vite e API FastAPI serverless no
mesmo domínio, conectada ao PostgreSQL no Neon com credencial renovada via `scrypt` e
origens autorizadas configuradas.

O responsável apresentou o MVP funcionando ao pai, que relatou que os demais sócios/
operadores não devem utilizar o sistema no dia a dia da peixaria. Com isso, o ciclo do
MVP encerra-se com 100% do escopo técnico entregue, testado, documentado e publicado,
cumprindo integralmente o propósito acadêmico e de portfólio de engenharia de software.

## Preparação para publicação unificada na Vercel — 27/11/2026

Revisão visual aprovada e salva no commit `3dd855c`. Preparada a estrutura do
monorepo para publicação unificada (frontend estático Vite + função serverless
FastAPI em Python no mesmo domínio da Vercel):

- Raiz: criados `vercel.json` (build `frontend/dist` + rewrites de `/api/*` e
  `/health*`), `api/index.py` (entrada ASGI do FastAPI) e `requirements.txt`
  (dependências enxutas de produção); `.vercel/` adicionado ao `.gitignore`.
- Backend serverless (`config.py`, `database.py`, `main.py`, `routes/health.py`):
  ativação automática de `NullPool` quando `VERCEL=1`, inicialização sob demanda do
  gerenciador de conexões caso o runtime serverless não execute `lifespan` e suporte
  a URL direta, lista separada por vírgula ou JSON em `AUTH_ORIGINS` (removendo `/`
  final acidental).
- Documentação: criado [DEPLOY-VERCEL.md](DEPLOY-VERCEL.md) com roteiro passo a passo
  (migração, pooler e backup/restauração no Neon, geração de hash e variáveis da
  Vercel) e atualizado o `README.md` principal.

Verificado nesta etapa: 35 testes do backend (incluindo `NullPool`, `AUTH_ORIGINS`,
entrada `api/index.py` sem `lifespan` e integração PostgreSQL no Neon), Ruff check e
format check, 24 testes do frontend, build de produção do Vite e `git diff --check`.
Próximo passo: executar `git push` e realizar o deploy na Vercel conforme
[DEPLOY-VERCEL.md](DEPLOY-VERCEL.md).

## Identidade visual marítima e melhorias operacionais no Dashboard — 27/11/2026

Integração completa salva no commit `faf2332`. Realizada revisão visual e ergonômica
focada em legibilidade para usuários menos familiarizados com tecnologia e identidade
própria da Peixaria Golfinho, sem adicionar dependências de JavaScript:

- Tipografia e conforto visual (`index.html`, `styles.css`): fonte `Plus Jakarta Sans`
  com fallback nativo, números `tabular-nums`, botões ampliados (`14px`, altura mínima
  `44px`, botão primário em azul-oceano contrastado) e campos de formulário em `16px`
  (evitando zoom forçado em navegadores mobile).
- Dashboard enriquecido (`Dashboard.tsx`, `IndicadoresDashboard.tsx`,
  `AlertaContasDashboard.tsx`, `FiltroPeriodoDashboard.tsx`, `LancamentosRecentes.tsx`
  e `utils/resumoDashboard.ts`): cabeçalho marítimo com saudação pelo perfil ativo e
  atalhos rápidos (`Registrar fechamento` e `Nova despesa`), faixa de aviso automático
  para contas vencidas ou vencendo hoje, destaque visual do atalho de período ativo,
  diferenciação cromática entre Entradas, Saídas e Balanço simples, e barra proporcional
  de faturamento por canal (`Pix · Cartão · Dinheiro`).

Verificado nesta sessão: 24 testes automatizados do frontend (`npm.cmd test`),
TypeScript (`tsc -b`), build de produção do Vite e `git diff --check` aprovados.
Servidores locais (`127.0.0.1:8000` e `localhost:5173`) seguem ativos para revisão
visual do responsável antes de preparar a publicação na Vercel.

## Integração completa de Despesas, Contas a Pagar e Dashboard à API — 27/11/2026

O responsável testou e confirmou no navegador o funcionamento de Fechamentos na API
(commit `d389849`). Implementado o Bloco 1B encerrando toda a camada local financeira:
criados `services/despesasApi.ts` e `services/contasApi.ts` sobre `apiFinanceira.ts`
e removidos `despesasStorage.ts` e `contasStorage.ts`.

Telas atualizadas: `pages/Despesas.tsx` (`FormularioDespesa.tsx`,
`ConfirmarExclusaoDespesa.tsx`), `pages/ContasApagar.tsx` (`FormularioConta.tsx`,
`DialogoAcaoConta.tsx`) e `pages/Dashboard.tsx` (que agora busca fechamentos e
despesas em paralelo via `Promise.allSettled`, preservando falha parcial independente).
Baixas de contas continuam projetadas automaticamente em `GET /api/v1/despesas` sem
dupla escrita, com navegação direta por `origemContaId` para gerenciar a conta.
`App.tsx` atualizado para refletir o ambiente de desenvolvimento 100% conectado à API.

Verificado nesta etapa (Node `v26.13.0`): 22 testes automatizados do frontend
aprovados (`npm.cmd test`, cobrindo validações de domínio e contratos HTTP de Acesso,
Fechamentos, Despesas, Contas a Pagar e Dashboard), TypeScript (`tsc -b`), build de
produção do Vite e `git diff --check` aprovados. Servidores locais (`127.0.0.1:8000`
e `localhost:5173`) permanecem ativos para conferência manual de Despesas e Contas.

Próximos passos para operação real: conferir manualmente Despesas e Contas no
navegador/celular, publicar frontend e API em HTTPS (`AUTH_COOKIE_SECURE=true`),
validar procedimento de backup e restauração no Neon e realizar validação com a
família na peixaria. Revisar, fazer commit e push antes de trocar de computador.

## Integração de Fechamentos e cliente HTTP financeiro no React — 27/11/2026

Commit do backend de Contas a Pagar registrado em `e3a7a98`. Implementado o Bloco 1A
de integração financeira no React: criado `services/apiFinanceira.ts` (cliente HTTP
compartilhado com cookie de sessão, `cache: no-store`, cabeçalho `X-Golfinho-Request: 1`,
mensagens sanitizadas e notificação automática de perda de autorização `401`/`403`
integrada à `AcessoAplicacao`, preservando rascunhos na aba) e `services/fechamentosApi.ts`
(conversão validada do contrato da API, listagem por período, busca por data, criação,
edição e exclusão com `versao`). Removido o armazenamento legado `fechamentosStorage.ts`.

Telas atualizadas: `pages/Fechamentos.tsx`, `FormularioFechamento.tsx` e
`ConfirmarExclusaoFechamento.tsx` agora consultam, cadastram, editam e excluem
diretamente na API, desabilitando ações durante o envio, buscando o registro ativo em
conflitos de data duplicada (`409`) para oferecer edição e mantendo o preenchimento em
falhas de rede ou conflito de versão. `pages/Dashboard.tsx` passou a carregar o
faturamento da API mantendo falha parcial independente em relação às despesas locais.
`App.tsx` ajustado para informar que Fechamentos já grava na API enquanto Despesas e
Contas a pagar permanecem temporariamente locais.

Verificado nesta sessão (Node `v26.13.0`): 30 testes automatizados do frontend
aprovados (`npm.cmd test`), checagem TypeScript (`tsc -b`), build Vite de produção e
`git diff --check` aprovados. Não foi executado teste manual em navegador com API/Neon
levantados nesta etapa.

Próximo bloco (Bloco 1B): conectar Despesas, Contas a Pagar e a parcela de despesas do
Dashboard à API, removendo o armazenamento financeiro local restante. Revisar, fazer
commit e push antes de trocar de computador.

## API de Contas a Pagar e projeção em Despesas — 27/11/2026

Implementado o módulo de Contas a Pagar no backend com cadastro em aberto, consulta
por período de vencimento e situação (`pendente`, `vencida`, `paga` em `UTC-03:00`),
consulta individual por ID, edição, baixa de pagamento (até hoje), reversão de
pagamento e exclusão lógica. Exige sessão válida, perfil ativo, cabeçalho de origem
nas mutações e controle de versão (`FOR UPDATE`). Contas pagas bloqueiam nova baixa,
edição e exclusão direta (`409`), exigindo desfazer o pagamento antes; a restrição
também é garantida no PostgreSQL (`ck_contas_pagar_exclusao_exige_conta_aberta`).
Cada operação grava seu evento em `eventos_conta_pagar` na mesma transação.

Integração sem dupla contagem: pagar ou desfazer pagamento altera apenas
`contas_pagar`, e `GET /api/v1/despesas` passa a projetar cada conta ativa paga no
período filtrado pela data do pagamento (`pago_em_data`), preenchendo
`origem_conta_id` com o ID da conta (`null` nas despesas manuais). Tentativas de
editar ou excluir diretamente uma despesa vinculada em `/api/v1/despesas/{id}`
retornam `409`. Contratos documentados em [API-CONTAS-A-PAGAR.md](API-CONTAS-A-PAGAR.md)
e atualizados em [API-DESPESAS.md](API-DESPESAS.md).

Verificado nesta sessão: 32 testes do backend aprovados contra o PostgreSQL do Neon
de desenvolvimento em schemas temporários revertidos ao final (incluindo fluxo HTTP
completo de Contas a Pagar, atomicidade de eventos, projeção/reversão em Despesas e
restrições de banco). Ruff check, Ruff format check e `git diff --check` aprovados.
Migração `0004` aplicada no Neon de desenvolvimento; `alembic current` confirmou
`0004 (head)` e `alembic check` não apontou diferenças para os modelos. O aviso
conhecido do TestClient/HTTPX permanece. Frontend não alterado nem reexecutado nesta
etapa.

Próximo bloco: conectar as telas financeiras do React (Fechamentos, Despesas, Contas
a Pagar e Dashboard) à API, tratando estados de carregamento, erros e transição dos
dados locais demonstrativos. Revisar, fazer commit e push antes de trocar de
computador.

## API de Despesas — 26/11/2026

Implementados cadastro manual, listagem por período, edição e exclusão lógica,
com sessão, perfil ativo, valores inteiros em centavos e controle de versão.
Permite várias despesas na mesma data e mudança de data na edição. Alteração e
evento com autoria entram na mesma transação. O contrato está em
[API-DESPESAS.md](API-DESPESAS.md).

Nesta etapa, 30 testes do backend passaram com o Neon em schemas temporários,
incluindo Fechamentos, controle de versão, migrações e reversão da edição quando
a gravação do evento falha. Ruff e `git diff --check` passaram. O aviso conhecido
do TestClient/HTTPX permanece. A migração `0003` foi aplicada no Neon de
desenvolvimento. `alembic current` confirmou `0003 (head)` e `alembic check`
confirmou que o banco corresponde aos modelos.

Ordem acordada com o responsável: concluir Contas a Pagar no backend antes de
conectar as telas e o Dashboard à API. O React financeiro ainda usa dados locais.

## API de Fechamentos — 26/11/2026

Git sincronizado com `git pull --ff-only`. Backend agora lista por período, cadastra,
edita e exclui logicamente fechamentos. Exige sessão e perfil ativo, valida centavos
e total, rejeita data duplicada e usa versão para evitar perda de atualizações.
Cada gravação registra o evento e a autoria na mesma transação. A implementação
reutiliza as tabelas existentes e o contrato vigente está em [API-FECHAMENTOS.md](API-FECHAMENTOS.md).

Verificado nesta sessão: 29 testes aprovados, incluindo o fluxo HTTP e o histórico
no PostgreSQL do Neon de desenvolvimento, em schema temporário revertido ao final.
Ruff e `git diff --check` aprovados. O aviso do TestClient/HTTPX permanece.
Próximo bloco: conectar Fechamentos e os
indicadores que o consomem no React, definindo como tratar os lançamentos locais.

## Retomada após confirmação do acesso — 19/11/2026

O responsável confirmou que o acesso funcionou no navegador com a senha que configurou. Próxima etapa: implementar a API de Fechamentos com validação, perfil ativo e histórico transacional. Em seguida, conectar o React à API para gravar e consultar no Neon. O responsável quer participar do próximo bloco em formato de aula guiada.

Antes dos commits, foram reexecutados 28 testes do backend com Neon e Ruff, além de 33 testes do frontend e build. Todos passaram. O aviso conhecido do TestClient/HTTPX permanece.

## Tela de acesso integrada — 19/11/2026

Usuário informou ter configurado o hash da senha e pediu o acesso funcionando. Conferido apenas presença do hash, sem imprimir segredo. `.env` local ajustado para `AUTH_COOKIE_SECURE=false`, necessário em HTTP local; permanece ignorado no Git. API e Vite iniciados em 127.0.0.1:8000 e localhost:5173. Cookie seguro continua padrão no código e deve ser true em HTTPS.

Criados `types/acesso.ts` (contratos), `services/acessoApi.ts` (HTTP com credenciais e proteção CSRF), `components/acesso/TelaAcesso.tsx` (entrada/perfis/erros) e `AcessoAplicacao.tsx` (consulta da sessão, transições e expiração). `main.tsx` monta o controle de acesso; `App.tsx` exibe nome, Trocar perfil e Sair, usando confirmação de formulário alterado. Aplicação fica montada e escondida quando sessão expira, preservando rascunhos na mesma aba. Falha na saída não desmonta a tela; saída confirmada desmonta sem apagar dados financeiros locais. Vite com porta fixa e proxy `/api`; CSS específico para entrada/perfis. Sem dependência nova. Não há migração ou integração dos registros financeiros: seguem locais/demonstrativos e compartilhados pelos perfis nesse navegador.

Verificado nesta etapa: 33 testes do frontend aprovados (dois novos de contrato HTTP e erros), build TypeScript/Vite aprovado após ajuste final de CSS. Primeiras tentativas de testes/build tiveram spawn EPERM; repetição com permissão adequada passou. API via proxy respondeu 401 sem sessão, página respondeu 200. Tela de entrada conferida no Edge headless com viewport mobile 390x844; largura de documento 390, sem rolagem horizontal, captura local em `.codex/verificacao-acesso/entrada-mobile-final.png` (ignorada no Git). Não testada entrada manual com a senha do usuário, nem fluxo visual completo de seleção/logout; senha não solicitada nem conhecida. Os 28 testes de backend são da etapa anterior deste mesmo trabalho, não reexecutados nesta etapa de frontend. Próximo bloco: Fechamentos no backend e integração financeira. Roteiro de execução atualizado no README e API-ACESSO.md. Revisar, commit e push antes de trocar de computador.

## Acesso e contexto de perfil no backend — 19/11/2026

Usuário autorizou continuar o bloco planejado de acesso. Implementados senha compartilhada da instalação (hash scrypt, sem senha padrão), sessão persistente de 30 dias em cookie HttpOnly/SameSite=Strict, token aleatório com apenas hash no banco, revogação no logout e invalidação por troca de credencial. Perfis ativos listados somente após autenticação; seleção/troca persistida por sessão e dependência `perfil_autorizado` pronta para exigir perfil ativo nas futuras rotas financeiras. Permissões operacionais iguais; nome continua autoria informada, não identidade individual comprovada. Origem explícita e cabeçalho próprio nas mutações, CORS restrito, respostas sem cache, erros sem eco de senha/conexão e bloqueio global persistente após cinco falhas em 15 minutos. Nenhuma senha real solicitada pelo chat ou gerada automaticamente.

Responsabilidades: `app/models/sessao.py` e migração 0002 persistem sessões/tentativas; `app/senhas.py` gera/verifica hash e oferece comando interativo; `app/services/acesso.py` controla entrada e tentativas; `app/acesso.py` valida sessão/origem/perfil; `app/schemas/acesso.py` define contratos; `app/routes/acesso.py` expõe entrada, consulta, perfis, seleção e saída. Configuração em `.env.example`/config; aplicação monta rotas e tratamento de erros. Fixture PostgreSQL movida para `tests/conftest.py`, compartilhada pelos testes de fundação e HTTP. Contrato, recuperação de acesso e roteiro completos em API-ACESSO.md. Nenhuma dependência adicionada.

Migração 0002 aplicada no Neon de desenvolvimento; `alembic current` confirmou `0002 (head)` e `alembic check` não encontrou operações pendentes. Preservados os quatro perfis e demais tabelas existentes. Verificação final: 28 testes aprovados, incluindo integração PostgreSQL e fluxo HTTP de acesso; usam schema isolado e rollback, sem sessões fictícias permanentes. Ruff check/formatação aprovados nos 30 arquivos Python. Aviso de descontinuação TestClient/HTTPX permanece. Frontend não alterado nem testado neste bloco. Senha local ainda precisa ser definida pelo responsável via `python -m app.senhas` e hash configurado no `.env`; acesso desabilitado até isso ocorrer. Não houve teste manual no navegador. Próximo bloco: schemas/serviço/rotas de Fechamentos e integração React/API, incluindo tela de acesso/seleção. Não declarar fluxo financeiro integrado ou produção pronta. Revisar, commit e push antes de trocar de computador.

## Cadastro inicial dos perfis — 19/11/2026

Usuário definiu somente quatro nomes operacionais: Renan, Jean, Vonei e Elian. Criado `backend/app/bootstrap_perfis.py`, comando explícito que lê configuração local e insere nomes ausentes numa única transação; trava a tabela durante o cadastro para serializar execuções, preserva cadastros existentes e não reativa desativados. Não usa dados financeiros reais. Executado no Neon: primeira execução criou quatro perfis; repetição criou zero. São cadastros permanentes, diferentes dos dados temporários dos testes anteriores.

Verificado nesta etapa: 15 testes aprovados, incluindo os três de integração PostgreSQL no Neon; novo teste cobre repetição e preservação de perfil desativado. Ruff check e format check dos arquivos Python alterados aprovados. Aviso TestClient/HTTPX permanece. Nenhuma alteração/teste/build do frontend. README do backend contém comando de execução. Não foram implementados login, sessão, permissões efetivas ou seleção de perfil na interface; nomes identificam autoria informada, não identidade autenticada. Próximo bloco: implementar acesso/contexto de perfil e então Fechamentos via API. Alterações anteriores de testes preservadas; revisar, commit e push antes de trocar de computador.

## Integração PostgreSQL verificada no Neon — 19/11/2026

Git limpo no início; `git pull --ff-only` confirmou atualização. Usuário confirmou tabelas existentes no Neon e pediu dados para testar. Ampliado `backend/tests/test_postgres.py` com liberação explícita de banco remoto de desenvolvimento (`TEST_ALLOW_REMOTE_DATABASE=1`), mantendo bloqueio padrão fora de localhost/golfinho_test. Testes criam schema aleatório e aplicam migração dentro de transação, sem modificar tabelas públicas; inserem perfil, fechamento e evento fictícios, verificam JSON do evento, restrições de valores, unicidade, exclusão lógica e recadastro. Rollback final e consulta ao catálogo confirmam remoção do schema. Roteiro reproduzível em backend/README.md, lendo credencial local sem imprimi-la.

Verificado nesta sessão: 14 testes aprovados, incluindo os dois de PostgreSQL no Neon; Ruff check aprovado e arquivo formatado. Aviso de descontinuação TestClient/HTTPX permanece. Nenhum dado fictício permanente inserido; a existência do evento de teste não implementa serviço de auditoria. Não executados alembic current/check no schema público, endpoint de prontidão ou testes/build do frontend. Migração comparada aos modelos apenas no schema isolado. Próximo bloco continua autenticação/contexto de perfil, depois fluxo financeiro de Fechamentos e integração React/API. Revisar, commit e push antes de trocar de computador.

## Retomada após conexão ao Neon — 16/11/2026

Usuário informou ter criado o banco no Neon e concluído com sucesso o roteiro de configuração local, migração e conexão da API. Evidência relatada pelo usuário; o Codex não executou nem inspecionou os resultados de `alembic current/check` ou `/health/ready` nesta etapa. Não registrar os testes PostgreSQL como executados: continuam pendentes. Notebook sem Docker; usar Neon de desenvolvimento para continuar, sem dados reais.

Frontend ainda usa localStorage. Próximo bloco: definir/implementar autenticação e contexto de perfil, depois schemas, serviço transacional, rotas de Fechamentos e integração React/API com carregamento e erros. Não basta trocar armazenamento por fetch sem implementar esses contratos. Primeira versão integrada de Fechamentos não equivale ao MVP completo: outros módulos financeiros do servidor e preparação de publicação/segurança continuam pendentes.

Atalhos do Dashboard já enviados no commit `99bf55c`, com 31 testes e build aprovados nesta sessão. Nesta etapa final somente documentação alterada; nenhum novo teste executado. `.env`, `.venv` e pacotes instalados permanecem locais e ignorados pelo Git. No outro computador: conferir status, executar `git pull --ff-only`, recriar ambiente Python quando necessário e configurar o `.env` local com segurança; não copiar segredos para o repositório.

## Atalhos de período no Dashboard — 16/11/2026

Git inicialmente limpo e `git pull --ff-only` confirmou repositório atualizado. Usuário está no notebook sem Docker e com internet instável; projeto Neon ainda não criado. Conexão PostgreSQL, migração aplicada e testes de integração do backend continuam pendentes.

Entregue bloco independente do banco: atalhos Hoje, Este mês até hoje e Mês anterior no Dashboard. Usam a data de America/Sao_Paulo no clique e preenchem o filtro compartilhado entre indicadores e listas. Edição manual, limpeza e memória dos filtros continuam disponíveis. `FiltroPeriodoDashboard.tsx` apresenta os botões; `utils/periodo.ts` calcula os limites; `tests/dashboard.test.mjs` verifica limites inclusivos, virada de ano, fevereiro bissexto e data inválida. Nenhuma dependência adicionada.

Verificado nesta sessão com Node 26.13.0: 31 testes aprovados e build TypeScript/Vite aprovado. Primeira tentativa bloqueada por spawn EPERM do sandbox; repetição com permissão adequada aprovada. Sem nova verificação visual/mobile. Para conferir: em `frontend`, executar `npm run dev`, abrir Dashboard e testar os três atalhos, ajuste manual, Limpar filtros e saída/retorno à tela. Dados continuam locais e demonstrativos; Neon não conectado. Revisar, fazer commit e push antes de trocar de computador.

## Revisão para envio ao Git — 12/11/2026

Responsável confirmou que este PC contém a versão mais atual e pediu enviar o trabalho existente, sem ajustes funcionais. Remoto consultado com `git fetch origin`: HEAD e origin/main sem divergência antes dos commits; pull dispensado por não haver novidades e haver alterações locais preservadas.

Verificado nesta sessão: backend com 12 testes aprovados e dois de PostgreSQL ignorados por ausência de conexão de teste; Ruff check e formatação aprovados, pip check sem conflitos. Frontend com 28 testes aprovados e build TypeScript/Vite aprovado, após repetir a execução com permissão de acesso aos arquivos. Node padrão 20.13.1 continua abaixo do requisito >=22.12.0; atualização do ambiente permanece pendente. Não houve nova verificação visual, inicialização de Docker ou migração aplicada. Aviso de descontinuação do TestClient/HTTPX permanece.

Entrega preserva somente a fundação da API: configuração, conexão, modelos, migração e rotas de saúde. Autenticação, operações financeiras HTTP, auditoria transacional e integração React/API ainda não implementadas. Preparados commits separados para os ajustes existentes do frontend e a base/documentação do backend. Confirmar o resultado do push no Git antes de trocar de computador.


## Fundação do backend — 09/11/2026

Usuário autorizou implementar e explicar em blocos, depois pediu um PostgreSQL local via Docker e limitou esta sessão à fundação por estar cansado. Não avançar silenciosamente para autenticação ou fluxo financeiro completo antes de ele retomar a revisão.

Criado `backend/`: pyproject e lock de versões resolvidas; .venv local ignorada no Git; aplicação FastAPI via factory/lifespan; configuração Pydantic Settings; conexão PostgreSQL/psycopg e dependência de sessão; modelos SQLAlchemy de perfis, fechamentos e eventos; Alembic configurado e migração 0001; rotas /health e /health/ready; testes e README com roteiro minucioso de leitura, execução e limites. O Compose usa PostgreSQL 18 em 127.0.0.1:55432, volume nomeado e credenciais fictícias exclusivas de teste, com base separada golfinho_test. Nenhum perfil ou dado financeiro real inserido. Não há serviços/rotas financeiras, autenticação ou ligação do React à API. A tabela de eventos, sozinha, não implementa auditoria transacional.

Verificado nesta entrega: instalação no ambiente isolado Python 3.14.2; 12 testes sem banco aprovados; 2 testes PostgreSQL preparados e ignorados por falta de conexão; Ruff check/formatação aprovados; pip check sem conflitos; Alembic gera SQL de upgrade da migração 0001 sem conectar; docker compose config --quiet aprovado. Aviso de descontinuação de HTTPX no TestClient emitido pela dependência e documentado; não foi suprimido. Build/testes do frontend NÃO foram reexecutados neste bloco, pois suas alterações pertencem aos blocos anteriores.

Docker Desktop instalado foi iniciado com autorização, mas o engine não subiu: resposta “Docker Desktop is unable to start”; logs indicam hasNoVirtualization: true. Nenhum container/banco criado, imagem não baixada, migração não aplicada, testes de constraints/rollback/metadata em PostgreSQL NÃO executados. Não afirmar que o banco está funcionando. Não alterar BIOS/recursos do Windows nem reiniciar o PC automaticamente. Retomar diagnóstico de virtualização/WSL com o responsável; configuração exata a verificar, sem presumir causa única. Depois subir Compose, aplicar migração, verificar alembic current/check e rodar testes na base local de teste.

Retomada: ler backend/README.md na ordem recomendada com o usuário; resolver banco local; executar testes ignorados; depois desenhar/implementar autenticação e perfil, serviço/contrato/rotas de Fechamentos e integração ponta a ponta. Módulo Fechamentos NÃO concluído no servidor. Revisão visual futura continua adiada. README principal/PROJETO atualizados para refletir fundação existente; percentuais antigos não recalculados. Alterações locais acumuladas nesta sessão ainda sem commit/push. Revisar e enviar antes de trocar de computador.


## Contrato e tabelas de Fechamentos — 09/11/2026

Usuário autorizou o próximo bloco de desenho após aprovar acesso com sessão mantida, seleção dos quatro perfis, exclusão com histórico e primeira versão online. Produzido [API-FECHAMENTOS.md](API-FECHAMENTOS.md): tabelas propostas de perfis, fechamentos e eventos; valores em centavos; total calculado; data imutável em edição; versão para conflitos; operações HTTP, filtros/paginação, erros e critérios de aceite. Recadastro após exclusão proposto com novo ID e índice único parcial por data ativa. Datas futuras continuam sem novo bloqueio nesta proposta; regra comercial ainda a definir. Mecanismo de autenticação/expiração/recuperação permanece pendente, sem bypass de produção.

Usuário considera o frontend visualmente genérico e quer identidade própria; redesign explicitamente adiado. PROJETO.md atualizado para não tratar visual atual como aprovação definitiva. Nenhum backend/tabela/migração criado ou executado, nenhum teste novo rodado neste bloco documental. Próximo bloco: implementação da base e do primeiro fluxo conforme o contrato, sem publicar dados reais antes de autenticação e recuperação dos dados. Homologação integrada dos ajustes anteriores do frontend continua parcial. Alterações seguem locais, sem commit/push.


## Decisões confirmadas na conversa — 09/11/2026

Confirmados FastAPI e quatro perfis de sócios com permissões operacionais iguais. Primeiro acesso autenticado com sessão mantida no navegador/aparelho; depois seleção do nome e opção de trocar perfil. Nome selecionado registra autoria informada, não identidade individual comprovada. Definir mecanismo de entrada, expiração/revogação e recuperação antes de implementar. Exclusões lógicas com histórico aprovadas, retirando registros das listas/totais operacionais. Primeira versão online; falhas devem avisar e preservar preenchimento na tela, sem fila offline. Aplicativo e comercialização continuam futuros. Detalhes em [API-PROPOSTA.md](API-PROPOSTA.md). Esta atualização é documental; nenhum backend, autenticação ou teste novo implementado/executado neste turno.


## Ajustes e discussão de API — 09/11/2026

Git estava limpo; `git pull --ff-only` atualizado de bd0fdb7 para 9c0d3d4. Lidos documentos de contexto e convenções após a atualização. Não foi criado backend nesta sessão.

Implementados os quatro ajustes deixados na revisão de 07/11:

- Despesas manuais: exclusão com diálogo, cancelar/Escape, foco inicial em Cancelar, retorno de foco ao histórico, tratamento de erro e recarga da lista. Despesas vinculadas continuam gerenciadas pela conta; o serviço também bloqueia exclusão direta.
- Formulários: comparação com os campos iniciais protege criação/edição de Fechamentos, Despesas e Contas ao navegar ou selecionar registro, com confirmação nativa. Fechamentos também confirma antes de abrir a edição de data duplicada. Cancelar/salvar reinicia a referência. Listener `beforeunload` somente enquanto houver alterações; o navegador controla o aviso e não garante exibição em todas as situações, principalmente encerramento de aplicativos mobile.
- Filtros de Dashboard e históricos mantidos na memória do provedor de navegação; recarregar encerra essa sessão. Sem biblioteca nova e sem persistência permanente de filtros.
- Gerenciar conta passa `origemContaId` e exibe a conta em seção identificada, fora dos filtros preservados do histórico, com ações por situação e aviso de conta ausente.

Arquivos: novo `hooks/SessaoNavegacao.tsx` concentra memória de filtros e proteção; App coordena destinos; formulários informam seus campos; históricos guardam filtros. Novo `ConfirmarExclusaoDespesa.tsx` apresenta confirmação; Despesas coordena exclusão e `despesasStorage.ts` remove somente manual. ContasApagar apresenta conta vinculada usando ItemConta existente.

Verificações nesta sessão: 28 testes de regras aprovados com Node 24.22.1 disponível no runtime do Codex (incluindo dois novos testes de exclusão, vínculo e falha de remoção); build TypeScript/Vite aprovado. Node padrão do terminal continua 20.13.1, abaixo do requisito do projeto; `npm test` nesse Node não expande o glob dos testes, por isso a suíte foi executada explicitamente com Node 24 e os quatro arquivos. Build executado com o Node padrão e aprovado; atualizar o ambiente padrão permanece pendente.

Navegador integrado, somente dados fictícios: cadastro de despesa, confirmação com foco em Cancelar, cancelamento preservando o registro, exclusão confirmada removendo-o, total local voltando a zero e filtro de Despesas preservado ao sair/voltar. Revisão do texto/acentuação realizada. Tentativa de verificar confirmação nativa de saída não produziu evidência suficiente na ferramenta; NÃO considerar esse fluxo homologado. Ainda conferir criação/edição nos três formulários, fechamento/reload de aba, filtros dos outros módulos, navegação até conta vinculada, erros na interface, teclado e largura 375 px. Não reapresentar verificações antigas como atuais. Implementação dos quatro itens entregue, homologação integrada parcial.

API: leitura pontual do CineRAG e pesquisa em documentação oficial geraram [API-PROPOSTA.md](API-PROPOSTA.md). Recomendação discutida: monorepo, API única FastAPI com rotas/serviços/schemas/models, PostgreSQL, SQLAlchemy/Alembic, contrato OpenAPI. É proposta, não implementação nem escolha final de acesso/hospedagem.

Contexto informado hoje: quatro sócios potenciais usuários (responsável, pai, tio e primo); publicação simples e uso no celular desejados; Vercel é ideia do usuário. Aplicativo é possibilidade futura. Acesso ainda a definir: recomendação de contas individuais, inicialmente permissões iguais se aprovadas. Venda futura imaginada como base adaptável por cliente; não há requisito confirmado de serviço multiempresa. Recomendada base comum configurável com implantação separada por cliente, a validar, sem iniciar SaaS ou forks por cliente agora.

Próximo passo: conferir homologação pendente do frontend e discutir contrato de Fechamentos, acesso, correções/auditoria e política de pagamento. Depois implementar o primeiro fluxo de API completo. Alterações locais sem commit/push nesta sessão; revisar antes de trocar de computador.


## Registro histórico — ajustes aprovados na revisão de 07/11/2026

O usuário pediu registrar esta revisão para o Codex executar os ajustes na próxima sessão. Priorizar os quatro itens abaixo, um bloco coerente por vez, conferindo o código atualizado antes de implementar. São pendências, não funcionalidades já entregues.

1. **Excluir despesas manuais:** adicionar ação com confirmação/cancelamento, tratamento de falhas e atualização da lista e do Dashboard. Não permitir excluir diretamente despesas derivadas de contas pagas; manter o gerenciamento pela conta de origem.
2. **Proteger formulários com alterações não salvas:** ao trocar de módulo ou selecionar outro registro, confirmar o descarte e permitir continuar preenchendo. Cobrir criação e edição nos três formulários; avaliar também recarregar/fechar a aba com o mecanismo apropriado do navegador. Não exibir confirmação quando nada foi alterado ou após salvar/cancelar.
3. **Preservar filtros durante a navegação:** manter o período do Dashboard ao sair e voltar, e os filtros dos históricos durante a mesma sessão de navegação. Não é necessário persistir filtros permanentemente nem criar uma biblioteca de estado apenas para isso.
4. **Abrir a conta vinculada diretamente:** em Despesas, “Gerenciar conta” deve levar à conta correspondente por `origemContaId`, identificando-a e oferecendo as ações permitidas para sua situação. Hoje abre somente a página geral. Tratar conta ausente e filtros que poderiam ocultá-la, preservando a regra de desfazer pagamento antes de editar conta paga.

Verificar fluxos integrados, teclado/foco, cancelamento, falhas de armazenamento e tela estreita conforme cada alteração. Acrescentar testes relevantes e executar testes e build. Atualizar este registro conforme os itens forem concluídos.

### Evidências e contexto da revisão

- Revisão do código da `main` no commit `850abaa3ed447e3433501a9dbea193e2a77b8db7`.
- Nesta revisão foram executados `npm ci --ignore-scripts --no-audit --no-fund`, `npm test` (26 testes aprovados) e `npm run build` (TypeScript e Vite aprovados), com Node 24.22.1.
- Não houve nova validação visual em navegador ou celular nesta revisão. Evidências de Edge headless em seções anteriores pertencem a sessões anteriores.
- O usuário concluiu as 8/8 etapas do DreamShaper e enviou os registros acadêmicos; isso não significa aprovação docente. Agora deseja continuar o produto para uso real da família na peixaria.
- Após os ajustes do frontend, planejar API FastAPI, PostgreSQL, acesso/autorização, backup e restauração antes de usar dados financeiros reais. A persistência atual continua local e demonstrativa. Não ampliar o escopo para novos módulos nesta tarefa.


Atualizado em 07/11/2026. Os quatro módulos planejados têm fluxos de frontend demonstrativos implementados; Contas a pagar é a entrega mais recente, para conferência do usuário. Backend e sincronização não existem.

## Contas a pagar — 07/11/2026

Usuário confirmou que queria contas/boletos da peixaria, não cobrança de clientes. Implementados cadastro, edição/cancelamento, vencimentos, situações calculadas (pendente/vencida/paga), filtros por vencimento/situação, contador e total da lista, pagamento com data/confirmação, desfazer pagamento e exclusão de contas em aberto com confirmação. Contas pagas exigem desfazer antes de editar/excluir. Foco inicialmente em Cancelar e Escape fecha as confirmações.

Regra proposta de integração: uma única escrita na conta registra pagamento. `carregarDespesas` inclui as despesas derivadas de contas pagas, sem gravar cópias; Dashboard usa essa mesma fonte pela data paga. Desfazer retira apenas a despesa vinculada. Despesas vinculadas exibem Gerenciar conta, com navegação para Contas a pagar, e não podem ser editadas diretamente. Despesa manual duplicando o mesmo boleto não é detectada automaticamente; não recadastrar o pagamento manualmente. Detalhes, organização dos arquivos e limites em [CONTAS-A-PAGAR.md](CONTAS-A-PAGAR.md).

Novos `types/contas.ts`, `utils/contas.ts`, `services/contasStorage.ts`, quatro componentes em `components/contas/` (formulário, histórico, item e diálogo) e `tests/contas.test.mjs`. Página ContasApagar coordena; App e Despesas conectam navegação/identificação dos vínculos. Suporte dos testes resolve imports relacionados automaticamente. Nenhuma dependência nova.

Verificação desta entrega: 26 testes automatizados e build com TypeScript aprovados. Edge headless isolado com dados fictícios: cadastro, vencida, cancelar edição/pagamento, falha de escrita mantendo conta em aberto, pagamento e despesa vinculada, Dashboard sem dupla contagem, filtro por situação, desfazer preservando despesa manual, cancelar/confirmar exclusão e persistência após recarregar. Em 375 px, lista sem rolagem horizontal e confirmação de pagamento dentro da tela. Sem conferência em celular físico ou auditoria completa de acessibilidade. Os quatro commits anteriores continuam locais, sem push; o usuário pediu completar este módulo antes de enviar.

Para testar: `cd frontend`, `npm.cmd run dev`; cadastrar uma conta fictícia de R$ 100,00, registrar pagamento, conferir Despesas e Dashboard, desfazer e conferir a retirada dos totais. Cancelar uma exclusão deve preservar; confirmar deve remover conta em aberto. Para corrigir uma paga, desfazer, editar e pagar novamente.

Próximas pendências: aceite do usuário em Contas/Dashboard e revisão geral do frontend; exclusão de despesas manuais; evolução por período do Dashboard; validação das regras com a peixaria. Os quatro módulos terem telas funcionais não significa frontend integralmente homologado nem aplicação pronta para produção. Depois: API/FastAPI, Neon, transações, autenticação/permissões, backup e publicação. As seções seguintes são o histórico das entregas anteriores.

## Dashboard integrado — 07/11/2026

### Encerramento da sessão

Entregas da sessão: consulta/validação/exclusão de Fechamentos, componentes organizados por responsabilidade, módulo Despesas, integração do Dashboard por período, testes e convenções permanentes com Conventional Commits. O usuário aprovou Fechamentos e Despesas; Dashboard entregue para conferência. Última validação do código: 18 testes e build aprovados, com fluxo integrado no Edge headless e ausência de rolagem horizontal em 375 px. Não foram adicionadas dependências.

Pendências para retomada: conferir o Dashboard com o usuário; exclusão de despesas; evolução por período quando útil; definir baixa e reversão de Contas a pagar sem dupla contagem antes de implementar; depois planejar API FastAPI/PostgreSQL no Neon, autenticação/permissões, backup/restauração e publicação. Requisitos devem ser validados na entrevista e a entrega acadêmica preparada com evidências reais. Persistência atual continua local e demonstrativa, sem sincronização entre aparelhos. Código e documentos serão salvos por commits coerentes nesta conclusão; verificar Git/pull no próximo computador.

O usuário testou Despesas e aprovou avançar. Dashboard agora lê fechamentos e despesas e aplica um único período inclusivo aos três indicadores e às listas de até cinco registros mais recentes de cada módulo. Sem datas inclui tudo; aceita início/fim abertos. Período invertido/inválido mostra aviso, indicadores sem números e nenhuma lista, evitando apresentar resultado enganoso. Período válido sem registros mostra zero e estados vazios.

Indicadores: faturamento registrado, despesas registradas e faturamento menos despesas registradas; a diferença pode ser negativa e não representa lucro ou saldo de caixa. Todos os cálculos em centavos. Falha de fonte mostra Indisponível nos indicadores dependentes, preservando os da fonte disponível; botão para tentar carregar novamente. Soma acima do limite seguro é informada, sugerindo período menor. Navegar de volta ao Dashboard após cadastrar/editar/excluir recarrega as fontes; não há sincronização entre aparelhos. O filtro volta a todas as datas ao remontar o Dashboard.

Organização: `pages/Dashboard.tsx` coordena leitura, período e erros. Novos `components/dashboard/FiltroPeriodoDashboard.tsx`, `IndicadoresDashboard.tsx` e `LancamentosRecentes.tsx` cuidam da interface. `utils/periodo.ts` valida/filtra por data; `utils/resumoDashboard.ts` calcula indicadores sem depender do React ou armazenamento. `tests/dashboard.test.mjs` verifica regras. Sem novas dependências; tutorial de fechamento foi substituído pela lista de despesas recentes.

Validação desta entrega: 18 testes aprovados (5 novos de Dashboard), TypeScript e build aprovados. Edge headless com dados fictícios e perfil isolado: totais completos/filtrados, limites inclusivos, diferença negativa, período vazio/invertido, listas filtradas, edição de fechamento pelo Dashboard, despesas corrigidas refletindo nos indicadores, falha parcial de leitura e recuperação pelo botão. Largura de 375 px sem rolagem horizontal. Sem nova verificação em celular físico ou auditoria visual completa.

Como conferir: `cd frontend`, `npm.cmd run dev`. Cadastrar fechamento fictício de R$ 60,00 e despesas de R$ 10,50 e R$ 20,00 na mesma data: filtrar o dia no Dashboard deve mostrar R$ 60,00 / R$ 30,50 / R$ 29,50. Editar uma despesa e voltar ao Dashboard atualiza os totais. `npm.cmd test` verifica os três blocos.

Próximos blocos: evolução por período do Dashboard e definição do fluxo de Contas a pagar (baixa sem dupla contagem, inclusive como desfazer); exclusão de despesas ainda não implementada. Não iniciar contas/banco sem resolver suas regras. Backend, autenticação e Neon continuam futuros. Revisar e fazer commit/push antes de trocar de computador. As seções abaixo registram entregas anteriores e suas pendências da época.

## Despesas — 07/11/2026

O usuário informou que testou Fechamentos e aprovou seguir para o próximo módulo. Registrar como aceite funcional do protótipo, não prontidão para produção, sincronização ou autenticação.

Despesas agora possui cadastro com data/descrição/valor, histórico, edição (inclusive correção da data), cancelamento, filtro inclusivo por período, contador e total filtrado. Várias despesas podem ter a mesma data: cada uma recebe UUID. Valores em centavos inteiros, data real, descrição obrigatória de até 160 caracteres e limites numéricos conferidos no formulário e serviço. Falha de gravação mantém campos; falha de leitura oferece tentar novamente. Zero é permitido conforme regra geral de valores não negativos. Categoria, pago/pendente e observações não foram adicionados, pois dependem de validação.

Estrutura: `pages/Despesas.tsx` coordena os dados e edição; `components/despesas/FormularioDespesa.tsx` contém campos e validação; `HistoricoDespesas.tsx` contém consulta e total; `services/despesasStorage.ts` lê/grava registros por `golfinho:demo:despesa:UUID`; `types/despesas.ts` define entidade e dados de cadastro. Reaproveitados utilitários de datas, centavos e BRL. Classe `form-input` adicionada nos estilos. Testes em `tests/despesas.test.mjs`; carregador TypeScript compartilhado em `tests/suporte/modulo.mjs`, reaproveitado pelos testes de fechamentos. Sem novas dependências.

Verificações desta entrega: 13 testes aprovados (5 novos de despesas e 8 anteriores), TypeScript e build aprovados. Edge headless com perfil isolado e dados fictícios: vazio, cadastro, duas despesas na mesma data, total, edição sem duplicar, cancelamento, filtro inclusivo, período invertido, descrição em branco, falha simulada de escrita preservando campos, persistência após recarregar e largura 375 px sem rolagem horizontal. Celular físico e revisão visual detalhada continuam sem nova verificação.

Próximo bloco: integrar despesas ao Dashboard com período comum para faturamento/despesas e indicador derivado corretamente rotulado. Nesta entrega os indicadores de despesas do Dashboard continuam sem valor; não apresentar esse módulo como já integrado. Exclusão de despesas ainda não faz parte desta entrega. Contas a pagar permanece em construção, com regra de baixa pendente. Banco/API não iniciados. Alterações ainda precisam de commit/push antes de trocar de computador.

Como conferir: `cd frontend`, `npm.cmd run dev`, abrir Despesas. Cadastrar Embalagens fictícias de R$ 10,50 e Gelo fictício de R$ 20,00 na mesma data: total R$ 30,50. Editar, cancelar, alterar o período e recarregar. `npm.cmd test` verifica os dois módulos.

## Consulta e validação de fechamentos — 07/11/2026

### Exclusão de fechamento — complemento autorizado em 07/11/2026

Botão Excluir no histórico abre `ConfirmarExclusaoFechamento.tsx`, um diálogo nativo com data/total, Cancelar inicialmente focado e fechamento por Escape. Confirmação chama a página, que usa `excluirFechamentoLocal`, remove apenas a chave da data, atualiza a lista e encerra a edição do mesmo registro. Erro de armazenamento mantém o diálogo aberto com alerta. Após excluir, foco retorna ao histórico. O Dashboard lê novamente os registros ao abrir e recalcula os indicadores.

Novo componente de confirmação; alterados histórico, página, serviço, estilos, formulário (informa início/fim de edição à página) e testes. Sem novas dependências. Escopo atualizado em PROJETO.md. O usuário relatou que o layout anterior funcionou na simulação mobile do notebook; isso não equivale a teste em celular físico.

Verificação desta entrega: oito testes automatizados e build com TypeScript aprovados. Conferência no Edge headless com perfil isolado e dados fictícios: data/total, foco inicial, Cancelar preservando registro, evento cancel usado por Escape fechando, erro simulado em removeItem preservando registro e exibindo alerta, exclusão durante edição limpando formulário, lista atualizada e Dashboard recalculado. Dashboard conferido em 375 px sem rolagem horizontal; o diálogo ainda não foi conferido visualmente em celular físico. Nenhum commit/push realizado nesta etapa.

Como conferir: `cd frontend`, `npm.cmd run dev`; cadastrar um fechamento fictício, abrir Excluir e cancelar. Abrir Editar, depois Excluir, confirmar e conferir formulário vazio, histórico e Dashboard. Recarregar: registro excluído não deve voltar. Para testes: `npm.cmd test`.

Organização revisada a pedido do usuário: `pages/Fechamentos.tsx` coordena carregamento e seleção; `components/fechamentos/FormularioFechamento.tsx` contém campos, validação e salvamento; `components/fechamentos/HistoricoFechamentos.tsx` contém filtros e listagem. Os três campos de pagamento usam a mesma estrutura visual. Erro ao carregar fica junto do histórico; foco é aplicado também ao selecionar edição a partir do histórico. Preferência registrada em AGENTS.md: explicar o mapa dos arquivos e separar responsabilidades para manter o código compreensível. Nenhum novo módulo funcional adicionado nesta revisão. TypeScript, os cinco testes e build novamente aprovados após a separação; conferência de navegador continua pendente.

Esta seção substitui as pendências anteriores de código de fechamentos. Próxima tarefa funcional: Despesas com data, descrição, valor, cadastro, edição, filtro por período e persistência local; depois conectar o Dashboard ao mesmo período. Não iniciar backend nesta etapa. Preferência para o banco futuro: PostgreSQL no Neon, para acesso em celular e computador.

Entregue: botão para abrir edição ao tentar salvar uma data repetida, sem sobrescrever o original; validação de calendário e correspondência da chave com a data; conversão e somas em centavos com limites seguros no formulário, armazenamento e Dashboard; histórico com Dinheiro/Pix/Cartão e filtro inclusivo por início/fim. Registro inválido em data ocupada é preservado e informado. Formulário com uma coluna no mobile e três a partir de 640 px; foco em Dinheiro ao abrir edição.

Alterados `Fechamentos.tsx`, `Dashboard.tsx`, `fechamentosStorage.ts` e `package.json`; criados `src/utils/financeiro.ts` e `tests/fechamentos.test.mjs`, sem novas dependências.

Verificações desta sessão: cinco testes automatizados aprovados (`npm.cmd test`), TypeScript e build de produção aprovados. Testes cobrem datas/bissextos, centavos/limites, duplicação, edição, registros inválidos e falha de escrita. A sandbox exigiu permissão para subprocessos de build/testes. Não houve teste de navegador nesta sessão: conferir duplicação, filtros, foco, teclado e mobile antes de encerrar Sprint 1.

Para conferir: `cd frontend`, `npm.cmd run dev`; registrar valores fictícios, repetir a data e abrir edição pelo botão, filtrar o histórico e recarregar. Dados continuam locais e sem sincronização.

## Retomada no PC e avaliação do MVP — 05/11/2026

Repositório clonado no PC em `C:\Users\renan\Documents\ChatGPT\Dreashaper unisul`, com origin configurado e main acompanhando origin/main. Dependências instaladas com npm ci e build de produção aprovado. Neste PC, Node 20.13.1 está abaixo do requisito >=22.12.0; atualizar o ambiente. Não presumir que a configuração Node via ZIP descrita mais abaixo para o notebook se aplica a este PC.

Mapeamento do código e plano de entrega salvos em [MAPEAMENTO-MVP.md](MAPEAMENTO-MVP.md): estimativa inicial de 30% do MVP completo, com pesos e limitações explícitos. Despesas e Contas a pagar são placeholders; API/banco ainda não existem. Prazo informado: final de novembro de 2026. O escopo final de aceite acadêmico ainda precisa ser confirmado.

Preferência mais recente: o usuário quer dirigir o projeto e delegar partes maiores ao Codex, mantendo entendimento das decisões. Isso atualiza a preferência anterior por digitar junto em pequenos passos; aulas guiadas continuam possíveis quando solicitadas.

AGENTS.md agora exige lembrete de pull no início da sessão e leitura dos três documentos de contexto. Ao encerrar, lembrar commit/push para trocar de computador. Nenhuma funcionalidade foi modificada nesta avaliação.

## Onde paramos

O cadastro, histórico, edição e cancelamento de fechamentos já foram construídos com o usuário. O Dashboard lê os registros salvos, soma o faturamento e exibe os cinco fechamentos mais recentes. O banner genérico foi substituído por uma ação direta de registrar fechamento.

Nesta entrega foi aplicada a ligação pendente: Editar no Dashboard leva o registro escolhido ao App, que abre Fechamentos com os campos preenchidos. A navegação normal limpa a seleção e abre um cadastro novo. O aviso global foi corrigido para explicar os registros locais e a ausência de sincronização.

O README documenta execução, clonagem e trabalho entre dois computadores. Repositório privado criado na conta do usuário: https://github.com/Renanmrqs/golfinho-gestao. O remoto `origin` deve apontar para esse endereço, e a branch principal é `main`. Clonar exige autenticação com acesso ao repositório. Os registros locais não são enviados ao GitHub.

**Próxima tarefa funcional: oferecer edição ao tentar cadastrar uma data já existente.** Hoje apenas há aviso orientando usar o botão Editar do histórico. Depois, revisar validação de datas, somas em centavos e layout mobile. Não iniciar backend.

## Estrutura atual

- `frontend/src/App.tsx`: layout compartilhado, navegação pelo estado `page` e seleção do fechamento para editar.
- `frontend/src/pages/Dashboard.tsx`: faturamento acumulado de todos os registros de demonstração, cinco mais recentes e botão Editar por registro.
- `frontend/src/pages/Fechamentos.tsx`: campos controlados, validação, cadastro, histórico, edição e cancelamento.
- `frontend/src/services/fechamentosStorage.ts`: salvar, carregar, conferir estrutura e atualizar registros no localStorage.
- `frontend/src/types/fechamentos.ts`: tipo compartilhado `Fechamento` (o nome do arquivo é plural).
- `frontend/src/components/Icon.tsx`: ícones compartilhados.
- `frontend/src/pages/Despesas.tsx` e `ContasApagar.tsx`: telas em construção.
- `frontend/src/styles.css`: Tailwind 4, identidade visual e estilos próprios.
- `frontend/src/vite-env.d.ts`: declarações do Vite para imports como CSS.

## Fluxos implementados

### Navegação e edição pelo Dashboard

Dashboard recebe `onOpenFechamentos` e `onEditarFechamento`. O segundo entrega o objeto escolhido ao App. `abrirEdicao` abre a página e guarda o registro em `fechamentoSelecionado`.

Fechamentos recebe `fechamentoInicial` e `onOpenDashboard`. Os estados dos campos e da data em edição usam a prop como valor inicial. A `key` por data ou `novo` no App reinicia o componente quando a seleção muda; não é necessário outro useEffect para preencher os campos. `navigate` limpa a seleção para evitar reabrir uma edição ao navegar normalmente.

A edição pelo histórico da própria página continua usando `iniciarEdicao`. Salvar ou cancelar limpa os campos e encerra a edição. A data não pode ser trocada durante a edição.

### Armazenamento

Chave: `golfinho:demo:fechamento:AAAA-MM-DD`.

Formato do objeto:

```ts
type Fechamento = {
  data: string
  dinheiroCentavos: number
  pixCentavos: number
  cartaoCentavos: number
}
```

Somente dados fictícios. O total não é salvo. Dinheiro, Pix e Cartão são convertidos em centavos inteiros no envio. Cartão é único, sem separar crédito e débito.

- `salvarFechamentoLocal`: retorna `salvo` ou `duplicado`.
- `atualizarFechamentoLocal`: retorna `atualizado` ou `nao-encontrado`.
- `carregarFechamentos`: filtra pelo prefixo, interpreta JSON, confere estrutura e centavos, ignora JSON inválido e ordena por data decrescente.
- `ehFechamento`: usa `unknown` e um type guard para conferir propriedades e números inteiros seguros não negativos. A data ainda é conferida apenas como string na leitura.

O formulário usa `onSubmit`, com validação e tratamento de falhas. O histórico carrega com useEffect na abertura e é atualizado após salvar. O Dashboard também lê ao abrir. Dados do navegador não são copiados pelo Git e não são sincronizados entre máquinas.

## Pendências

1. Duplicação: oferecer edição do registro existente diretamente no fluxo de cadastro.
2. Validar datas completamente e conferir correspondência entre data do registro e chave no armazenamento.
3. Total do formulário ainda soma `Number()` dos textos em reais. Ajustar para calcular também a exibição a partir de centavos e conferir limites da soma.
4. Exibir os três componentes nas listas e avaliar filtros por período. O histórico atual mostra data e total.
5. Revisar UX e visual com linguagem direta. Despesas e indicador derivado continuam sem valor: não tratar módulo ausente como despesas reais iguais a zero.
6. Revisar mobile, foco, teclado, estados vazios e falhas de armazenamento. Não considerar Sprint 1 encerrada antes desses checks.
7. Atualizar documentação conforme novos passos; requisitos e hipóteses de entrevistas continuam separados em `PROJETO.md`.

## Validação e ambiente

O usuário confirmou manualmente cadastro, histórico, atualização automática, edição, cancelamento e indicadores do Dashboard durante a construção.

Em 05/11/2026, após a ligação do Editar no Dashboard:

- Build de produção passou, incluindo verificação TypeScript.
- Teste integrado no Edge em modo headless, com perfil isolado e dados fictícios: cadastro, seleção pelo Dashboard, preenchimento dos campos, edição sem duplicar, cancelamento sem alterar o armazenamento, navegação pela sidebar iniciando cadastro novo, bloqueio de duplicação e persistência após recarregar.
- Conferida atualização do faturamento no Dashboard após editar.
- Conferida navegação mobile em 375 px e ausência de rolagem horizontal no Dashboard e no formulário.
- A revisão visual detalhada e a auditoria completa de acessibilidade continuam pendentes. O teste de navegador foi uma conferência local, sem adicionar dependências ao projeto.

Node é usado via ZIP na pasta `nodejs` do usuário, com PATH de usuário. Git está disponível e há uma conta do GitHub configurada no Git Credential Manager. Não gravar credenciais nem dados locais no repositório.

Comandos, dentro de `frontend/`:

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run typecheck
npm.cmd run build
```

`npm.cmd ci` instala pelo lockfile. `Ctrl+C` encerra o Vite. O primeiro acesso no outro computador começa sem os fechamentos locais do notebook.

## Como colaborar

O usuário sabe JavaScript básico e está aprendendo TypeScript/React. Quer codar e entender as decisões. Orientar um passo pequeno por vez, com localização e resultado esperado. Evitar entregar alterações em três arquivos de uma vez sem contextualizar.

Props curtas podem ficar em uma linha. JSX com muitos filhos deve ser indentado em dois espaços e quebrado por bloco. Evitar linhas gigantes. Conferir o código real quando ele pedir revisão, pois alterações manuais podem deixar nomes duplicados ou chaves fora de lugar.

Já praticou estado, props, eventos, renderização condicional, useEffect, localStorage, JSON, arrays, map/reduce/some/every e tipos compartilhados. Explicar conforme a necessidade, sem presumir domínio de tudo.

Nesta entrega, o usuário autorizou aplicar diretamente as últimas alterações e preparar/publicar o repositório para usar em outro computador. Essa autorização não muda a preferência geral por construir junto nas próximas aulas.
