# Mapeamento do MVP — Golfinho Gestão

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
