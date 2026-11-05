# Andamento — Golfinho Gestão

Atualizado em 05/11/2026. Sprint 1 em andamento, somente frontend de demonstração.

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
