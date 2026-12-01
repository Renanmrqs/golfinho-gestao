# Mapeamento do MVP — Golfinho Gestão

## Evolução pós-MVP em blocos — 28/11/2026

Com o MVP base 100% entregue, iniciou-se uma trilha de evolução focada em percepção de produto real, redução de atrito no celular e inteligência visual (os sócios são o pai e o tio do responsável; o primo **Elian** cuida da gestão operacional — priorizando Fechamentos e Despesas sem burocracia de categorias, e mantendo Contas a pagar como apoio complementar):

- **Bloco 1 (concluído):** remoção de avisos de protótipo em produção, PWA instalável (`manifest.webmanifest`, ícones e Service Worker enxuto), botão *Mostrar senha* e rotas por URL (`/fechamentos`, `/despesas`, `/contas`) com suporte ao botão Voltar.
- **Bloco 2 (concluído):** senha a partir de 6 caracteres, sessão renovável automática de 365 dias e suavização do limite de tentativas (10 falhas seguidas em 1 minuto).
- **Bloco 3 (concluído):** atalho *Últimos 7 dias*, comparativo automático dos indicadores com o período equivalente anterior e gráfico interativo de evolução diária/mensal no Dashboard.
- **Bloco 4 (concluído):** busca rápida por texto (sem acento/maiúsculas) no histórico de Despesas, exportação do período no Dashboard (resumo copiável para WhatsApp, planilha CSV para Excel e impressão/PDF limpa) e bloqueio de tradução automática indevida no navegador (`notranslate`).
- **Bloco 5 (concluído):** aba `Histórico` (`/historico` e `GET /api/v1/historico`) com linha do tempo auditada (antes/depois, pagamentos e exclusões) e identificação de autoria (`Por Elian`, etc.) diretamente nos itens de Fechamentos, Despesas e Contas.
- **Bloco 6 (concluído):** modo `"Só o total (caderno)"` em Fechamentos (migração `0005` com atualização automática segura de `0004` e sem distorcer a barra de meios de pagamento) + leitura por foto de caderno/cupons em Despesas e Fechamentos via Gemini Flash (`POST /api/v1/ia/ler-foto`, `GEMINI_API_KEY` no servidor, compressão JPEG no navegador e conferência humana em lote antes de salvar) + liberação da correção de data em Fechamentos.

### Ideias salvas para depois do teste de campo (sem alterar código agora)
- **Notificações Push no celular (Web Push / VAPID no PWA):** avisar automaticamente nos celulares dos 4 perfis quando alguém salvar um fechamento diário (ex.: *"Elian gerou o fechamento de hoje — Total: R$ ..."*), usando o PWA já instalado na tela inicial sem custo de serviço externo.
- **Simplificação visual do Dashboard:** recolher gráficos/exportações secundárias, remover botão `Imprimir` e simplificar os filtros de data para facilitar o uso pelos sócios mais velhos, além de eventual ajuste de paleta.
- **Base configurável para venda ("white-label"):** separar nome do comércio e equipe em configuração para facilitar implantação isolada em outros comércios.
- **Pagamentos e retiradas da equipe (rascunho — 30/11/2026):** registro simples de diárias, salários, vales ou retiradas (pessoa, data, valor, meio Pix/Dinheiro, tipo e observação). Avaliar somente após feedback de uso real e, se aprovado, desenvolver em branch separada definindo antes o impacto no Dashboard (despesa operacional vs. visão separada) e a privacidade entre os 4 perfis.

## Encerramento do MVP publicado e validado — 27/11/2026

Publicação unificada em HTTPS na Vercel concluída e confirmada pelo responsável
(`https://golfinho-gestao.vercel.app`), com acesso autenticado e integração completa ao
PostgreSQL no Neon. Após demonstração ao pai do responsável, foi informado que a equipe
da peixaria não adotará o sistema na rotina diária — resultado real de validação de
campo que encerra o escopo do MVP (100% das entregas técnicas e de validação concluídas).

## Preparação para deploy na Vercel e revisão visual — 27/11/2026

Revisão visual marítima aprovada pelo responsável (`3dd855c`) e estrutura de
publicação unificada na Vercel (`vercel.json`, `api/index.py`, `requirements.txt`,
`NullPool` automático e [DEPLOY-VERCEL.md](DEPLOY-VERCEL.md)) concluída e testada
(35 testes backend + 24 testes frontend + build Vite). Repositório pronto para
`git push` e publicação em HTTPS.

## Integração financeira React/API 100% concluída — 27/11/2026

Concluído o Bloco 1B (`despesasApi.ts`, `contasApi.ts` e Dashboard em paralelo na API)
e removidos os últimos módulos de `localStorage` financeiro. 22 testes do frontend e
build de produção Vite aprovados nesta etapa; Fechamentos homologado manualmente pelo
responsável no navegador.

### Estimativa recalculada do MVP: **93%** (100% do escopo funcional codificado)

| Frente | Peso no MVP | Pontos concluídos | Estado atual e o que falta |
| --- | ---: | ---: | --- |
| Base visual e navegação | 10 | 9 | Layout, proteção de formulários, filtros e reconexão integrados; falta conferência final em celular físico. |
| Fechamentos diários | 20 | 20 | 100% integrado ponta a ponta e conferido no navegador pelo responsável. |
| Dashboard | 15 | 15 | Faturamento, despesas (incluindo contas pagas), diferença e atalhos 100% na API. |
| Despesas | 15 | 15 | Cadastro, edição, exclusão manual e projeção de contas pagas 100% na API. |
| Contas a pagar | 10 | 10 | Cadastro, edição, baixa, reversão, exclusão e vínculo com Despesas 100% na API. |
| API, banco e integração | 15 | 15 | React ↔ FastAPI ↔ Neon PostgreSQL (migrações `0001`–`0004`) completos nos 4 módulos e no acesso. |
| Qualidade e proteção dos dados | 10 | 8 | Testes automatizados de front e back aprovados; faltam conferência manual final de Despesas/Contas e rotina testada de backup/restauração. |
| Publicação e entrega | 5 | 1 | Documentação e contratos completos; faltam deploy em HTTPS e validação com a família. |
| **Total** | **100** | **93** | **Código funcional do MVP concluído; restam apenas deploy HTTPS, backup e validação em campo (7%).** |

## Fechamentos integrados à API no React — 27/11/2026

Cliente HTTP financeiro compartilhado (`apiFinanceira.ts`) e serviço `fechamentosApi.ts`
integrados às telas de Fechamentos e Dashboard, com reconexão de sessão preservando
preenchimento. Removido `fechamentosStorage.ts`. 30 testes do frontend e build Vite
aprovados nesta sessão. Despesas e Contas a Pagar no React seguem locais até o
próximo bloco (Bloco 1B).

### Estimativa recalculada do MVP: **86%**

| Frente | Peso no MVP | Pontos concluídos | Estado atual e o que falta |
| --- | ---: | ---: | --- |
| Base visual e navegação | 10 | 9 | Layout, confirmação de descarte, filtros em sessão e reconexão de acesso integrados; falta revisão em celular físico. |
| Fechamentos diários | 20 | 20 | Módulo 100% integrado ponta a ponta (React ↔ FastAPI ↔ Neon) com versão e auditoria. |
| Dashboard | 15 | 14 | Faturamento já vem da API; falta ler despesas da API no Bloco 1B. |
| Despesas | 15 | 13 | API (`0003`) pronta com projeção de contas pagas; falta conectar a tela do React (Bloco 1B). |
| Contas a pagar | 10 | 8 | API (`0004`) pronta; falta conectar a tela do React (Bloco 1B). |
| API, banco e integração | 15 | 13 | Backend 100% pronto + Acesso e Fechamentos integrados no React; faltam Despesas e Contas no React. |
| Qualidade e proteção dos dados | 10 | 8 | 30 testes frontend + 32 testes backend aprovados hoje; faltam rotina verificada de backup/restauração e homologação integrada final. |
| Publicação e entrega | 5 | 1 | Documentação e contratos prontos; faltam deploy online em HTTPS e validação real com a família. |
| **Total** | **100** | **86** | **Faltam apenas o Bloco 1B no React (~7%) e deploy/operação (~7%).** |

## Contas a Pagar no backend e estimativa atualizada — 27/11/2026

API de Contas a Pagar concluída com cadastro, listagem por vencimento/situação,
busca por ID, edição, baixa, reversão, exclusão lógica e auditoria transacional.
`GET /api/v1/despesas` projeta contas ativas pagas pela data do pagamento com
`origem_conta_id`, evitando dupla escrita. Migração `0004` aplicada e conferida no
Neon de desenvolvimento (`0004 (head)` e `alembic check` limpo); 32 testes do
backend e Ruff aprovados nesta sessão.

### Estimativa recalculada do MVP: **82%**

Recálculo em 27/11/2026 mantendo os mesmos pesos planejados em 05/11:

| Frente | Peso no MVP | Pontos concluídos | Estado atual e o que falta |
| --- | ---: | ---: | --- |
| Base visual e navegação | 10 | 9 | Layout, confirmação de descarte, filtros em sessão e tela de acesso/perfil integrados; falta revisão em celular físico. |
| Fechamentos diários | 20 | 18 | Frontend local completo + API (`0001`) pronta e testada; falta conectar a tela do React à API. |
| Dashboard | 15 | 13 | Indicadores, atalhos de período e listas recentes prontos localmente; falta consumir dados da API. |
| Despesas | 15 | 13 | Frontend local completo + API (`0003`) com projeção de contas pagas; falta conectar a tela do React à API. |
| Contas a pagar | 10 | 8 | Frontend local completo + API (`0004`) com baixa/reversão e vínculo sem duplicação; falta conectar a tela do React à API. |
| API, banco e integração | 15 | 12 | FastAPI, Neon, migrações `0001`–`0004`, acesso integrado e todos os módulos financeiros prontos na API; falta integração React financeira. |
| Qualidade e proteção dos dados | 10 | 8 | 33 testes frontend (sessão anterior) + 32 testes backend (nesta sessão), versão otimista, auditoria atômica, hash scrypt e CSRF; faltam rotina verificada de backup/restauração e homologação integrada final. |
| Publicação e entrega | 5 | 1 | Documentação e contratos prontos; faltam deploy online em HTTPS e validação real com a família. |
| **Total** | **100** | **82** | **Backend do MVP 100% concluído; restam integração React/API (~11%) e deploy/operação (~7%).** |

## Despesas no backend — 26/11/2026

API de despesas manuais disponível para cadastro, consulta por período, edição
e exclusão lógica com autoria e histórico. Migração `0003` aplicada e conferida
no Neon de desenvolvimento. Antes da integração com o React, implementar Contas
a Pagar e definir como a baixa passa a compor a consulta de despesas sem duplicação.

## Fechamentos no backend — 26/11/2026

Listagem por período, cadastro, edição e exclusão lógica disponíveis via API com
perfil ativo, controle de versão e eventos transacionais. Fluxo HTTP verificado
no Neon em schema temporário. Fechamentos e Dashboard no React ainda consomem
dados locais. Próximo bloco: integração React/API. Ver ANDAMENTO.md.

## Acesso na interface — 19/11/2026

Tela de entrada e seleção de perfil integrada à API; consulta de sessão no carregamento, nome/Trocar perfil/Sair no topo e tratamento de falhas. Desenvolvimento requer API 8000, Vite localhost:5173 e cookie sem Secure somente em HTTP local. 33 testes frontend e build aprovados; tela de entrada mobile 390 px conferida no Edge. Login manual com senha do usuário e fluxo visual de seleção/saída ainda a conferir. Finanças continuam locais/demonstrativas, sem associação de autoria financeira ou integração no Neon. Próximo bloco: Fechamentos API/React. Ver ANDAMENTO.md.

## Acesso no backend — 19/11/2026

Implementadas entrada por senha da instalação, sessão persistente/revogável e listagem/seleção dos perfis ativos por sessão. Migração 0002 aplicada no Neon; current confirmou head e check não encontrou diferença dos modelos. 28 testes aprovados nesta etapa, incluindo PostgreSQL e acesso HTTP; Ruff aprovado. Senha local ainda a configurar; nenhuma tela de acesso adicionada. Dependência de autorização pronta para as futuras operações financeiras, que continuam pendentes, assim como integração React/API. Não equivale a Fechamentos completo ou liberação para dados reais. Contrato e roteiro em API-ACESSO.md; evidências em ANDAMENTO.md. Percentuais históricos não recalculados.

## Perfis iniciais — 19/11/2026

Renan, Jean, Vonei e Elian cadastrados no Neon por comando transacional repetível (`app.bootstrap_perfis`); quatro inseridos e zero na repetição. 15 testes do backend aprovados, incluindo três de PostgreSQL. Seleção no frontend, autenticação/sessão e autorização continuam pendentes; cadastro de nomes não conclui acesso nem integração financeira. Detalhes em ANDAMENTO.md.

## Neon — verificação de 19/11/2026

14 testes do backend aprovados nesta sessão, incluindo migração/comparação com modelos e regras financeiras em PostgreSQL no Neon de desenvolvimento. Dados fictícios de perfil, fechamento e evento inseridos somente em schema temporário; transação revertida e remoção do schema confirmada. Nenhuma população permanente ou integração React/API. Estado da migração do schema público não conferido por esses testes. Autenticação e serviços financeiros continuam pendentes; percentuais históricos não recalculados. Ver ANDAMENTO.md e backend/README.md para evidência e comando.

## Neon — atualização de 16/11/2026

Usuário relatou sucesso na criação/configuração do banco Neon e no roteiro de migração/conexão da API. Resultados não inspecionados pelo Codex; testes de integração PostgreSQL não executados nesta etapa. Substitui a pendência anterior de criar o Neon, sem concluir o módulo de API: autenticação, operações financeiras e integração React ainda faltam. Frontend permanece demonstrativo/local. Próximo fluxo: acesso e Fechamentos de ponta a ponta. Percentuais históricos não recalculados; detalhes em ANDAMENTO.md.

## Dashboard — 16/11/2026

Adicionados atalhos Hoje, Este mês até hoje e Mês anterior ao filtro compartilhado dos indicadores e listas. Sem banco ou dependências novas. Nesta sessão: 31 testes e build aprovados; conferência visual/mobile pendente. Sem recalcular percentuais históricos. Notebook sem Docker; Neon ainda não criado/conectado e validação PostgreSQL permanece pendente. Detalhes em ANDAMENTO.md.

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


## Atualização — 07/11/2026

Última entrega: Contas a pagar implementado com cadastro, edição, consulta por vencimento/situação, pagamento, reversão e exclusão pendente. Pagamentos projetam despesas vinculadas sem cópia, consumidas pelo Dashboard; regras propostas em CONTAS-A-PAGAR.md, ainda a validar com a peixaria. Vinte e seis testes e build aprovados; fluxo integrado, erros, persistência e largura 375 px conferidos no Edge headless. Quatro módulos com fluxos demonstrativos, ainda com pendências de revisão, evolução do Dashboard e exclusão de despesas manuais; não declarar MVP/produção ou homologação completa. Banco/API não iniciados. Os registros abaixo são históricos.

Entrega atual: Despesas aprovado pelo usuário e integrado ao Dashboard. Filtro único inclusivo para faturamento, despesas, diferença e listas recentes; valores negativos, vazio, falha parcial de fonte e limites de soma tratados. Dezoito testes e build aprovados; fluxo integrado conferido no Edge headless, incluindo edição dos módulos e recuperação de falha, com largura 375 px sem rolagem horizontal. Ver ANDAMENTO.md. Evolução gráfica por período, exclusão de despesas, Contas a pagar e backend ainda pendentes. Os parágrafos e percentuais abaixo são o histórico de avaliações anteriores, não uma medição atual.

Entrega mais recente: usuário aprovou Fechamentos para esta etapa; Despesas implementado com cadastro, edição/cancelamento, persistência local, múltiplos registros por data, filtro e total do período. Treze testes e build aprovados; fluxo conferido no Edge headless, incluindo erros de escrita, persistência e largura 375 px. Ver ANDAMENTO.md. Próximo bloco passa a ser integração de Despesas no Dashboard com período comum. Exclusão de despesas, Dashboard integrado, API e banco não foram implementados nesta entrega. As avaliações abaixo são históricas e não representam o código atual de Despesas.

Complemento solicitado e implementado: excluir fechamento por data com confirmação, cancelamento, tratamento de erro e encerramento da edição correspondente. Requisito registrado em PROJETO.md. Oito testes e build aprovados; fluxo de exclusão conferido no Edge headless com dados fictícios, inclusive lista/Dashboard e erro de remoção. Detalhes e limites em ANDAMENTO.md; não equivale a homologação completa de todos os fluxos ou celular físico.

Implementadas as pendências de código da etapa 1: edição ao repetir data, calendário/chave consistentes, totais seguros em centavos, componentes no histórico e filtro por período. Formulário ajustado para uma/três colunas e foco ao editar. Cinco testes automatizados, TypeScript e build aprovados; revisão de navegador/mobile pendente, sem declarar a Sprint 1 encerrada.

Próximo bloco: Despesas com cadastro, edição, persistência e filtro; depois Dashboard com período comum. Contas a pagar continua dependendo da regra de baixa sem dupla contagem. Preferência para banco futuro: PostgreSQL no Neon; integração não iniciada.

O percentual de 30% abaixo é a referência de 05/11, não uma medição atual. Não recalculado sem conferir os novos fluxos no navegador. Ler as pendências da etapa 1 junto desta atualização.

Avaliação em 05/11/2026. Prazo informado pelo usuário: final de novembro de 2026.

## Estimativa de progresso

**Referência inicial: aproximadamente 30% do MVP completo.** É uma estimativa de planejamento baseada em entregas funcionais, não em linhas de código, quantidade de telas ou horas restantes. Não significa que exatamente 70% do tempo de trabalho esteja por fazer.

Base considerada: quatro módulos financeiros descritos em PROJETO.md, API FastAPI, PostgreSQL e preparação mínima para uma entrega com dados persistidos no servidor. O escopo acadêmico final e os requisitos de uso operacional ainda precisam ser confirmados. Se a entrega for somente um protótipo local, o denominador muda.

| Frente | Peso no MVP | Pontos concluídos | Evidência e lacunas |
| --- | ---: | ---: | --- |
| Base visual e navegação | 10 | 8 | Layout, identidade, quatro páginas e menu mobile implementados; revisão visual e acessibilidade detalhadas pendentes. |
| Fechamentos diários | 20 | 15 | Cadastro, histórico, edição, cancelamento e persistência local; faltam validações completas, limites das somas e melhorias de consulta. |
| Dashboard | 15 | 5 | Faturamento acumulado e cinco fechamentos recentes com edição; faltam período, despesas, indicador derivado e evolução. |
| Despesas | 15 | 0 | Página com aviso de construção; sem cadastro, edição, listagem ou persistência. |
| Contas a pagar | 10 | 0 | Página com aviso de construção; sem vencimentos, status ou baixa. |
| API, banco e integração | 15 | 0 | Backend ainda não existe; dados somente no navegador. |
| Qualidade e proteção dos dados | 10 | 2 | Validações e tratamento de erros parciais; faltam verificações dos módulos futuros, autenticação/permissões, backup e validação no servidor para uso real. |
| Publicação e entrega | 5 | 0 | Instruções locais existem, mas não foi verificada uma aplicação publicada nem o pacote acadêmico de entrega. |
| **Total** | **100** | **30** | **Estimativa inicial, a revisar por entrega verificada.** |

O frontend corresponde a 28 dos 70 pontos das cinco primeiras frentes, cerca de 40% do escopo funcional de interface proposto. Já a Sprint 1 é um recorte menor, concentrado em layout e fechamentos, e está próxima de concluir; isso não equivale ao MVP completo pronto.

## O que o código atual faz

- `frontend/src/App.tsx`: layout, navegação por estado React, menu mobile e seleção de fechamento para editar. Recarregar volta ao Dashboard; não há roteador por URL.
- `frontend/src/pages/Fechamentos.tsx`: registra Dinheiro, Pix e Cartão para uma data, calcula total, lista registros e permite edição e cancelamento. Bloqueia duplicação por data.
- `frontend/src/services/fechamentosStorage.ts`: lê e grava fechamentos no localStorage, verifica a estrutura básica, ignora JSON inválido e ordena por data decrescente.
- `frontend/src/pages/Dashboard.tsx`: soma todos os fechamentos locais e mostra os cinco mais recentes. Despesas e indicador derivado aparecem sem valor, corretamente evitando inventar resultados.
- `frontend/src/pages/Despesas.tsx` e `ContasApagar.tsx`: somente estrutura visual de módulos futuros.
- `frontend/src/styles.css`: identidade visual, componentes e regras responsivas. A existência dessas regras não comprova todos os fluxos em celular.

Stack atual: React 19, TypeScript, Vite e Tailwind 4. Sem biblioteca de rotas, API, PostgreSQL ou autenticação implementados.

## Pendências e ordem recomendada

### 1. Encerrar o fluxo de fechamentos

- Oferecer abrir a edição quando a data já existir, em vez de apenas orientar buscar no histórico.
- Validar datas de calendário e a correspondência da data com a chave armazenada.
- Calcular o total exibido com centavos e verificar limites seguros tanto por registro quanto no acumulado do Dashboard.
- Exibir Dinheiro, Pix e Cartão no histórico; permitir consulta por período.
- Conferir estados vazios, erros de armazenamento, teclado, foco e celular após as mudanças.

Pronto quando: cadastrar, consultar, corrigir e recarregar um fechamento preserva os valores e respeita uma entrada por data, inclusive nos casos inválidos.

### 2. Construir Despesas

- Começar pelos campos confirmados no escopo proposto: data, descrição e valor.
- Implementar cadastro, listagem, edição e filtro por período, com validação e persistência.
- Validar categoria e pago/pendente antes de torná-los obrigatórios.
- Alimentar despesas e faturamento menos despesas do Dashboard no mesmo período.

Pronto quando: uma despesa registrada ou editada aparece na consulta e altera os indicadores corretamente. Não chamar o indicador de lucro ou saldo de caixa.

### 3. Definir e implementar Contas a pagar

- Confirmar se entra na entrega de novembro; hoje está no planejamento como etapa posterior.
- Definir descrição, valor, vencimento, status e fluxo de baixa.
- Resolver antes de implementar como a baixa gera ou vincula uma despesa, evitando dupla contagem; definir também como desfazer uma baixa.

Pronto quando: consultar pendências e registrar pagamento tem efeito financeiro consistente e verificável.

### 4. Implementar persistência compartilhada

- Definir contratos da API a partir dos fluxos de fechamentos e despesas já compreendidos.
- Criar FastAPI, PostgreSQL, migrações e validações no servidor; usar Decimal/NUMERIC para valores financeiros.
- Trocar a camada local por chamadas à API, com estados de carregamento e erro.
- Garantir unicidade da data de fechamento no banco.
- Para dados reais: autenticação, permissões, configuração de segredos, backup e restauração verificada antes de liberar o uso.

A prioridade anterior continua sendo encerrar a Sprint 1. Esta análise planeja o backend; não autoriza iniciá-lo automaticamente nesta etapa.

### 5. Preparar entrega

- Validar a rotina com a família e registrar evidências reais, separadas de hipóteses.
- Publicar o ambiente de demonstração e conferir os fluxos no endereço publicado.
- Preparar instruções de instalação/configuração e roteiro de apresentação.
- Conferir exigências acadêmicas do DreamShaper/Unisul; os documentos revisados não apresentam uma rubrica final completa.

## Plano de referência até novembro

Proposta de sequência, não compromisso de prazo sem confirmar disponibilidade e exigências:

- Até 08/11: confirmar escopo da entrega e encerrar pendências essenciais de fechamentos.
- De 09 a 15/11: despesas e Dashboard por período; definir regra de contas a pagar.
- De 16 a 22/11: API, banco e integração dos fluxos prioritários; contas a pagar conforme escopo confirmado.
- De 23 a 26/11: publicação, proteção dos dados e verificações integradas.
- De 27 a 30/11: correções, documentação e apresentação; evitar novos módulos.

Risco principal: quatro módulos, backend e publicação ainda representam trabalho relevante para menos de um mês. Se houver atraso, negociar o recorte de Contas a pagar antes de sacrificar a consistência de fechamentos/despesas ou a preparação da entrega. Não ampliar para estoque, catálogo, pedidos, emissão fiscal ou integração com PDV nesta entrega.

## Evidências e limites desta avaliação

- Leitura dos requisitos, andamento e código atual dos módulos, armazenamento, layout e estilos em 05/11/2026.
- Dependências instaladas neste PC e build de produção com TypeScript aprovado nesta sessão de trabalho, antes do mapeamento.
- Nenhum novo teste de navegador foi executado para esta análise. Os testes de navegador descritos em ANDAMENTO.md são evidências anteriores, não uma nova verificação neste PC.
- PC atual: Node 20.13.1; package.json exige >=22.12.0. O build passou, mas o ambiente deve ser alinhado ao requisito.
- Nenhuma função do produto foi alterada por esta análise. Percentuais não certificam segurança, adequação financeira ou aceite acadêmico.

## Continuidade entre computadores

Este documento, PROJETO.md, ANDAMENTO.md e AGENTS.md devem ficar no Git. Antes de trabalhar: conferir alterações locais e executar `git pull --ff-only` quando o estado permitir. Ao terminar: revisar, commit e push. O Git sincroniza código e documentação; não sincroniza os registros do localStorage.

Atualizar os pontos apenas quando a entrega correspondente tiver evidência de funcionamento; revisar os pesos se o usuário confirmar um escopo diferente.
