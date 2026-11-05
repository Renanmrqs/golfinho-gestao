# Golfinho Gestão

MVP de gestão financeira para a Peixaria Golfinho, desenvolvido como projeto de extensão universitária e aprendizado prático de React e TypeScript.

**Sprint 1 em andamento:** frontend de demonstração com dados fictícios e armazenamento temporário no navegador. Sem backend, API ou autenticação.

## O que já funciona

- Layout responsivo com sidebar e menu mobile, em português do Brasil.
- Páginas separadas: Dashboard, Fechamentos, Despesas e Contas a pagar.
- Dashboard com faturamento registrado de todos os fechamentos de demonstração e lista dos cinco mais recentes.
- Cadastro de fechamento com Data, Dinheiro, Pix e Cartão; total automático em BRL.
- Histórico carregado ao abrir a tela e atualizado após salvar.
- Edição por data a partir do histórico ou do botão Editar no Dashboard, com cancelamento.
- Bloqueio de cadastro duplicado para a mesma data. A interface orienta usar Editar no histórico.
- Validação de campos obrigatórios, valores não negativos e centavos inteiros seguros.
- Mensagens de sucesso, erro e falha de armazenamento.

Despesas e Contas a pagar são telas em construção. Os indicadores de despesas e de faturamento menos despesas ficam sem valor até a implementação desses registros. Faturamento registrado não representa lucro, saldo de caixa ou disponibilidade bancária.

## Rodar em outro computador

Instale Git e Node.js 22.12 ou superior, com npm. Clone o repositório da sua conta:

```powershell
# Se estiver privado, autentique-se no GitHub com uma conta que tenha acesso.
git clone https://github.com/Renanmrqs/golfinho-gestao.git
cd golfinho-gestao/frontend
npm.cmd ci
npm.cmd run dev
```

Abra o endereço exibido pelo Vite no terminal, normalmente http://localhost:5173. Para encerrar, pressione `Ctrl+C`.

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
git commit -m "Descreve a alteração realizada"
git push
```

Adicione ao `git add` outros arquivos que realmente alterou, se necessário. Confira o `git status` antes de criar o commit. Faça commit e push antes de trocar de computador. Se houver alterações locais ou o pull avisar sobre divergência, resolva isso antes de continuar; não use comandos de descarte para forçar a sincronização.

## Stack e organização

React, TypeScript, Vite e Tailwind CSS 4. Backend futuro previsto com FastAPI e PostgreSQL; ainda não implementado.

```text
frontend/
  src/
    components/Icon.tsx             # Ícones compartilhados
    pages/Dashboard.tsx             # Indicadores e últimos fechamentos
    pages/Fechamentos.tsx           # Formulário, histórico e edição
    pages/Despesas.tsx              # Tela em construção
    pages/ContasApagar.tsx          # Tela em construção
    services/fechamentosStorage.ts  # Salvar, carregar e atualizar no navegador
    types/fechamentos.ts            # Formato de um fechamento
    App.tsx                        # Layout, navegação e seleção para editar
    main.tsx                       # Entrada do React
    styles.css                     # Tailwind e estilos próprios
    vite-env.d.ts                  # Tipos do Vite, incluindo imports de CSS
  package.json
  package-lock.json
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

## Próximos passos

Consulte o [mapeamento do MVP](docs/MAPEAMENTO-MVP.md) para a avaliação de progresso, lacunas e sequência proposta até a entrega de novembro. As instruções de continuidade para o Codex ficam em `AGENTS.md`; mantenha esses arquivos no Git para usá-los nos dois computadores.

- Oferecer edição diretamente ao tentar cadastrar uma data existente.
- Validar datas de forma completa, conferir limites das somas e calcular o total do formulário a partir dos centavos.
- Exibir também Dinheiro, Pix e Cartão nas listas; avaliar filtros por período.
- Revisar mobile, acessibilidade e apresentação dos módulos ainda não implementados.
- Validar as necessidades com a família antes de ampliar o escopo.

A Sprint 1 ainda não está concluída. Consulte [o contexto do projeto](docs/PROJETO.md) e [o andamento](docs/ANDAMENTO.md) antes de continuar.
