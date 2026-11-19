# Golfinho Gestão

MVP de gestão financeira para a Peixaria Golfinho, desenvolvido como projeto de extensão universitária e aprendizado prático de React e TypeScript.

**Em desenvolvimento:** frontend de demonstração com dados fictícios e armazenamento temporário no navegador. Acesso por senha/sessão e seleção de perfil integrados ao backend FastAPI/PostgreSQL; integração financeira ainda pendente. Veja [backend/README.md](backend/README.md) e [configuração de acesso](docs/API-ACESSO.md).

## O que já funciona

- Entrada por senha, sessão mantida, seleção/troca entre quatro perfis e saída pela interface.

- Layout responsivo com sidebar e menu mobile, em português do Brasil.
- Páginas separadas: Dashboard, Fechamentos, Despesas e Contas a pagar.
- Dashboard com faturamento, despesas e diferença no mesmo período; listas dos cinco fechamentos e despesas mais recentes do período.
- Filtro inclusivo por início/fim, valores negativos, estados vazios e tratamento independente de erros das fontes.
- Cadastro de fechamento com Data, Dinheiro, Pix e Cartão; total automático em BRL.
- Histórico carregado ao abrir a tela e atualizado após salvar.
- Edição por data a partir do histórico ou do botão Editar no Dashboard, com cancelamento.
- Bloqueio de cadastro duplicado para a mesma data, oferecendo abrir o registro existente para editar.
- Exclusão pelo histórico com confirmação de data/total, cancelamento e atualização dos indicadores ao abrir o Dashboard.
- Histórico com Dinheiro, Pix, Cartão e filtro por período.
- Validação de campos obrigatórios, valores não negativos e centavos inteiros seguros.
- Mensagens de sucesso, erro e falha de armazenamento.
- Despesas com data, descrição e valor, cadastro, edição/cancelamento, filtro por período e total; vários registros na mesma data.

Contas a pagar tem cadastro, edição, vencimentos/situação, filtros, pagamento, desfazer pagamento e exclusão de contas em aberto. Pagamentos entram automaticamente como despesas vinculadas: não recadastre o mesmo gasto manualmente. Para corrigir conta paga, desfaça o pagamento antes. As regras são propostas do protótipo, detalhadas em [Contas a pagar](docs/CONTAS-A-PAGAR.md).

Dashboard usa exclusivamente os registros locais de demonstração. Faturamento menos despesas registradas não representa lucro, saldo de caixa ou disponibilidade bancária. Sem datas no filtro, são considerados todos os registros; os filtros são preservados durante a navegação e reiniciados ao recarregar a aplicação.

## Rodar em outro computador

Instale Git e Node.js 22.12 ou superior, com npm. Clone o repositório da sua conta:

```powershell
# Se estiver privado, autentique-se no GitHub com uma conta que tenha acesso.
git clone https://github.com/Renanmrqs/golfinho-gestao.git
cd golfinho-gestao/frontend
npm.cmd ci
npm.cmd run dev
```

O acesso também exige backend rodando. Configure ambiente Python, banco/migrações e senha conforme
[API-ACESSO.md](docs/API-ACESSO.md). Em outro terminal, a partir da raiz:

```powershell
cd backend
.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Para HTTP local, use `AUTH_COOKIE_SECURE=false` no `.env` do backend. Abra http://localhost:5173,
digite a senha e escolha seu perfil. Vite encaminha `/api` ao backend em `127.0.0.1:8000`.
Para encerrar cada serviço, pressione `Ctrl+C` no terminal correspondente.

No macOS/Linux, use `npm` no lugar de `npm.cmd`. O comando `npm.cmd ci` instala as versões registradas no `package-lock.json`; `node_modules/` não precisa ser copiado entre máquinas.

No Windows, também é possível usar a distribuição ZIP do Node. Adicione a pasta que contém `node.exe` e `npm.cmd` ao PATH do seu usuário e reinicie o VS Code para que novos terminais reconheçam os comandos.

**O Git sincroniza o código. Os fechamentos do localStorage não vão para o GitHub e não são sincronizados entre computadores ou navegadores.** No outro PC, o protótipo começa sem registros. Use somente dados fictícios; limpar os dados do navegador pode apagar os registros.

## Trabalhar entre notebook e PC

Na raiz do projeto, antes de começar:

```powershell
git pull --ff-only
cd frontend
npm.cmd ci
npm.cmd run dev
```

Quando terminar, na raiz do projeto:

```powershell
git status
git add README.md docs frontend/src
git commit -m "feat(fechamentos): adiciona consulta por período"
git push
```

Adicione ao `git add` outros arquivos que realmente alterou, se necessário. Confira o `git status` antes de criar o commit. Faça commit e push antes de trocar de computador. Se houver alterações locais ou o pull avisar sobre divergência, resolva isso antes de continuar; não use comandos de descarte para forçar a sincronização.

## Stack e organização

Siga as [convenções de desenvolvimento e commits](docs/CONVENCOES.md). Os commits usam Conventional Commits (`feat`, `fix`, `refactor`, `docs`, `chore`, entre outros), e os arquivos são separados por responsabilidade.

React, TypeScript, Vite e Tailwind CSS 4 no frontend. FastAPI/PostgreSQL/SQLAlchemy/Alembic em `backend/`, com rotas de saúde, autenticação por sessão e seleção de perfil; módulos financeiros e integração React/API ainda pendentes. [Como executar e entender o backend](backend/README.md).

```text
frontend/
  src/
    components/Icon.tsx             # Ícones compartilhados
    pages/Dashboard.tsx             # Coordena fontes, período e erros
    components/dashboard/          # Filtro, indicadores e lançamentos recentes
    utils/periodo.ts                # Validação e consulta inclusiva por data
    utils/resumoDashboard.ts        # Cálculos dos indicadores em centavos
    pages/Fechamentos.tsx           # Coordenação dos registros e ações
    components/fechamentos/         # Formulário, histórico e confirmação de exclusão
    pages/Despesas.tsx              # Coordenação do cadastro e edição de despesas
    components/despesas/           # Formulário e histórico com filtro/total
    services/despesasStorage.ts     # Persistência local de despesas por identificador
    types/despesas.ts               # Entidade e dados de cadastro de despesa
    pages/ContasApagar.tsx          # Coordena contas, pagamentos e confirmações
    components/contas/             # Formulário, filtros/lista, item e diálogo
    services/contasStorage.ts      # Persistência e transições de pagamento
    types/contas.ts                # Entidade e contrato de cadastro
    utils/contas.ts                # Validação, data e situação das contas
    services/fechamentosStorage.ts  # Salvar, carregar e atualizar no navegador
    types/fechamentos.ts            # Formato de um fechamento
    utils/financeiro.ts             # Datas, centavos e formatação de moeda
    App.tsx                        # Layout, navegação e seleção para editar
    main.tsx                       # Entrada do React
    styles.css                     # Tailwind e estilos próprios
    vite-env.d.ts                  # Tipos do Vite, incluindo imports de CSS
  package.json
  package-lock.json
  tests/fechamentos.test.mjs        # Regras e armazenamento, incluindo exclusão
  tests/despesas.test.mjs           # Cadastro, identidade, edição e validação
  tests/dashboard.test.mjs          # Período comum, resultados e falhas de fonte
  tests/contas.test.mjs             # Pagamento, reversão e integração sem duplicação
  tests/suporte/modulo.mjs          # Carregamento TypeScript compartilhado nos testes
docs/
  PROJETO.md                       # Contexto e requisitos
  ANDAMENTO.md                     # Ponto de retomada e pendências
AGENTS.md                          # Instruções de colaboração
```

A navegação usa estado React: ao recarregar, volta ao Dashboard. O App guarda o fechamento selecionado, passa esse registro por props e usa uma `key` para iniciar um novo formulário ao trocar entre cadastro e edição. O formulário recebe os valores iniciais diretamente nos estados, sem precisar de um efeito adicional para preenchê-los.

O Tailwind é conectado pelo plugin `@tailwindcss/vite`. Classes utilitárias, como `mt-4`, convivem com classes próprias, como `card`, definidas no `styles.css`. Não há biblioteca extra de rotas, componentes ou ícones.

## Armazenamento de demonstração

Cada data usa a chave `golfinho:demo:fechamento:AAAA-MM-DD`. O conteúdo é um objeto convertido em texto com `JSON.stringify`, com os campos `data`, `dinheiroCentavos`, `pixCentavos` e `cartaoCentavos`.

A leitura usa `JSON.parse`, confere a estrutura e os centavos, ignora registros malformados e ordena por data decrescente. O total é derivado dos componentes, sem duplicá-lo no armazenamento. Cartão é um campo único.

O armazenamento depende do navegador e da origem (protocolo, endereço e porta). Não é banco de dados, backup ou controle financeiro operacional.

## Verificações

Dentro de `frontend/`:

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

`typecheck` confere TypeScript; `build` verifica os tipos e gera `frontend/dist/`; `preview` permite abrir o build localmente.

Para conferir o fluxo com dados fictícios:

1. Registre uma data com Dinheiro 10, Pix 20 e Cartão 30: o total deve ser R$ 60,00.
2. Confira o registro no histórico e a mensagem de sucesso.
3. Tente cadastrar a mesma data: a gravação deve ser bloqueada.
4. Edite pelo histórico, salve e confira que a quantidade de registros não aumentou.
5. Abra o Dashboard: o faturamento deve refletir todos os registros, e a lista deve mostrar no máximo cinco.
6. Clique em Editar no Dashboard: o formulário deve abrir preenchido e com a data bloqueada.
7. Cancele uma edição: os dados salvos devem permanecer intactos. Abra Fechamentos pela sidebar: deve iniciar um cadastro novo.
8. Recarregue a aplicação: os registros devem continuar disponíveis no mesmo navegador e endereço.
9. Confira entradas obrigatórias e valores negativos, além do menu mobile em largura de 375 px e da navegação por teclado.
10. Clique em Excluir: confira data/total e cancele; o registro deve continuar salvo.
11. Exclua um registro aberto em edição: confirme, confira o formulário limpo e abra o Dashboard para verificar o novo total. Recarregue para conferir que o registro não volta.
12. Na mesma data de um fechamento fictício de R$ 60,00, cadastre despesas de R$ 10,50 e R$ 20,00. Filtre esse dia no Dashboard: deve mostrar R$ 60,00 / R$ 30,50 / R$ 29,50. Corrija uma despesa e volte ao Dashboard para conferir a mudança.
13. Filtre um período sem registros: indicadores zerados e listas vazias. Inverta as datas: aviso e indicadores sem valores. Limpe os filtros para voltar a todos os registros.
14. Cadastre uma conta fictícia de R$ 100,00. Ela não deve entrar nas despesas enquanto estiver em aberto. Registre pagamento e confira o lançamento vinculado em Despesas e o total no Dashboard.
15. Desfaça o pagamento: a conta volta a ficar em aberto e sua despesa sai dos totais, preservando despesas manuais. Edite e pague novamente: deve aparecer uma única vez. Contas pagas não permitem edição/exclusão sem desfazer o pagamento.

## Próximos passos

Consulte o [mapeamento do MVP](docs/MAPEAMENTO-MVP.md) para a avaliação de progresso, lacunas e sequência proposta até a entrega de novembro. As instruções de continuidade para o Codex ficam em `AGENTS.md`; mantenha esses arquivos no Git para usá-los nos dois computadores.

- Adicionar evolução por período ao Dashboard quando houver dados suficientes.
- Validar com a peixaria o fluxo de Contas a pagar e conferir o módulo com o usuário.
- Conferir os ajustes recentes: exclusão de despesas, proteção de formulários, filtros e navegação à conta vinculada.
- Resolver a virtualização indisponível do Docker neste PC e executar a migração/testes PostgreSQL.
- Concluir acesso e Fechamentos de ponta a ponta antes dos demais módulos do backend.
- Revisar mobile, acessibilidade e identidade visual em etapa própria.
- Validar as necessidades com a família antes de ampliar o escopo.

A Sprint 1 ainda não está concluída. Consulte [o contexto do projeto](docs/PROJETO.md) e [o andamento](docs/ANDAMENTO.md) antes de continuar.
