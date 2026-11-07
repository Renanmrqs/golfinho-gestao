# Andamento — Golfinho Gestão

## Próxima sessão — ajustes aprovados após revisão de 07/11/2026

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
