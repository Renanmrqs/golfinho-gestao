# Instruções para o Codex — Golfinho Gestão

## Início de sessão e memória do projeto
- No início de cada nova sessão de trabalho, lembrar o usuário: **Antes de começar, vamos conferir o Git e fazer `git pull --ff-only` para trazer o que foi feito no outro computador.**
- Conferir `git status --short --branch` antes de atualizar. Com alterações locais ou divergência, explicar a situação e preservar o trabalho; nunca descartar alterações para forçar o pull. Se não houver acesso à rede, informar que a atualização não foi confirmada.
- Antes de alterar código, ler `docs/PROJETO.md`, `docs/ANDAMENTO.md` e `docs/MAPEAMENTO-MVP.md`. Estes arquivos são a memória compartilhada do projeto entre computadores e sessões; não presumir acesso automático a conversas antigas.
- Ao concluir uma etapa, atualizar o andamento e, quando mudar o escopo ou progresso, o mapeamento. Registrar o que foi realmente verificado, sem apresentar testes antigos como executados na sessão atual.
- Ao encerrar trabalho com alterações, lembrar de revisar, fazer commit e push antes de trocar de computador. Documentos locais só chegam ao outro computador depois de commit, push e pull.
- Preferência atual: o usuário quer dirigir o produto e delegar partes maiores da implementação ao Codex para acelerar a entrega, mantendo explicações curtas das decisões. Implementar uma tarefa coerente por vez, sem exigir que ele escreva cada linha. Se pedir uma aula guiada, acompanhar no ritmo solicitado.

## Objetivo
Desenvolver um MVP de gestão financeira simples para a Peixaria Golfinho, um pequeno comércio familiar. O produto deve ser agradável visualmente, responsivo e fácil de usar por pessoas sem formação técnica. Priorizar utilidade real e entrega incremental; não construir um ERP completo.

## Organização do repositório
Usar um único repositório (monorepo): `frontend/` para React e, quando necessário, `backend/` para FastAPI. Manter `docs/` para requisitos e decisões. Não criar estruturas ou abstrações sem necessidade. Ler `docs/PROJETO.md` antes de implementar funcionalidades.

## Organização profissional e continuidade
- Tratar o projeto como software real que será mantido e poderá ser reutilizado no futuro. Seguir [docs/CONVENCOES.md](docs/CONVENCOES.md).
- Organizar por responsabilidade: páginas coordenam a tela; componentes apresentam partes da interface; serviços acessam dados; tipos definem contratos; utilitários contêm funções independentes. Não concentrar tudo numa página.
- Evitar arquivos de centenas de linhas com responsabilidades distintas e JSX comprimido. Separar quando melhorar entendimento e manutenção, sem criar pastas, componentes ou abstrações apenas para cumprir limite de linhas.
- Extrair partes reutilizáveis quando houver repetição real; manter regras específicas do negócio identificáveis. Não generalizar prematuramente para um produto futuro.
- Antes de implementar, explicar brevemente o bloco e os arquivos envolvidos. Ao concluir, apresentar arquivos criados/alterados, responsabilidades, fluxo de dados, como testar e limitações. O usuário quer acompanhar e compreender mesmo delegando a implementação.

## Commits
- Usar Conventional Commits: `tipo(escopo): descrição`, com escopo opcional e descrição curta em português.
- Tipos: `feat` para funcionalidade; `fix` para correção; `refactor` para reorganização sem mudar comportamento; `docs` para documentação; `test` para testes; `style` para formatação de código; `chore` para manutenção; `build` para ferramentas/dependências de build; `ci` para automações de integração; `perf` para desempenho. Mudanças visuais de produto usam `feat` ou `fix`, conforme a intenção, não `style` automaticamente.
- Cada commit deve representar uma mudança coerente. Revisar diff e arquivos staged, preservar alterações do usuário e executar verificações pertinentes antes de commitar. Não misturar mudanças sem relação nem incluir segredos, dados reais ou artefatos gerados.
- Não alterar histórico publicado nem executar push forçado sem autorização explícita. Registrar alterações incompatíveis com `!` e explicação no corpo quando existirem.
- Exemplos: `feat(fechamentos): adiciona filtro por período`, `fix(fechamentos): impede duplicação por data`, `refactor(fechamentos): separa formulário e histórico`, `docs: registra convenções do projeto`.

## Stack planejada
- Frontend: React, TypeScript, Vite e Tailwind CSS.
- Backend futuro: Python, FastAPI e PostgreSQL.
- Sprint 1: somente frontend; dados fictícios e persistência local temporária (localStorage), explicitamente identificados como demonstração.

## Diretrizes de implementação
- Manter arquivos organizados por responsabilidade. Separar formulário, histórico e coordenação da página quando a tela concentrar responsabilidades; evitar arquivos extensos com lógica e interface misturadas sem necessidade. Ao entregar, explicar arquivos criados/alterados e o fluxo entre eles para o usuário manter controle.
- Implementar uma tarefa por vez; explicar resumidamente o que mudou, quais arquivos foram criados e como testar.
- Antes de mudanças grandes, apresentar plano curto. Evitar dependências e bibliotecas extras sem justificativa.
- Componentes reutilizáveis quando houver repetição real; tipagem TypeScript explícita para entidades e contratos.
- Interface em português do Brasil; moeda BRL e datas no padrão brasileiro.
- Design: SaaS moderno, limpo, azul-marinho e azul-oceano, com cards, sidebar e responsividade mobile. Dar prioridade à simplicidade operacional.
- Validar entradas, valores monetários não negativos e datas; não usar números de ponto flutuante como representação financeira definitiva no backend (preferir Decimal/NUMERIC).
- Não inventar integrações com o PDV National Sistemas. Ainda não foi verificada a disponibilidade de exportação/API.
- Não inserir dados financeiros reais ou pessoais em código, commits, screenshots de exemplo ou testes. Usar dados fictícios.
- Não implementar autenticação improvisada nem disponibilizar dados reais publicamente. Antes de produção, planejar autenticação, permissões, backups e segurança.
- Não presumir que hipóteses do diagnóstico acadêmico foram confirmadas por entrevistas. Separar fatos relatados pelo responsável, observações e requisitos propostos.

## Regras de negócio confirmadas
- O fechamento diário é conferido por forma de pagamento: **Dinheiro + Pix + Cartão** (cartão é um valor único, sem separar crédito e débito).
- Atualmente, no caderno da peixaria é registrado somente o **faturamento total** do dia.
- No sistema, registrar os três componentes e calcular automaticamente o total. Não exigir digitação duplicada do total.
- Para o MVP, permitir um fechamento por data e edição posterior; ao registrar uma data existente, oferecer edição em vez de duplicar silenciosamente.
- Despesas simples incluem data, descrição e valor; situação pago/pendente e categoria são propostas a validar na entrevista.

## Limites do MVP
- Módulos planejados: dashboard, despesas, fechamentos diários e contas a pagar.
- Salários, vales, retiradas de sócios, fiado, importação do PDV e multiempresa são possibilidades futuras, não escopo obrigatório da Sprint 1.
- Indicadores do protótipo devem ser corretamente rotulados: faturamento registrado não é necessariamente lucro, saldo de caixa ou disponibilidade bancária. Não misturar valores demonstrativos históricos com dados de fechamentos reais.

## Sprint 1 — ordem sugerida
1. Inicializar `frontend/` com Vite + React + TypeScript.
2. Configurar Tailwind e identidade visual.
3. Criar layout responsivo com sidebar e navegação.
4. Implementar dashboard com dados fictícios e indicação clara de demonstração.
5. Implementar formulário e histórico de fechamentos (Dinheiro, Pix, Cartão, total calculado).
6. Permitir edição por data e persistência local temporária.
7. Testar fluxos básicos, estados vazios e layout mobile.

## Forma de colaboração
O desenvolvedor é estudante e quer compreender as decisões. Explicar conceitos relevantes sem exagerar na complexidade. Não gerar centenas de linhas sem contextualizar. Ao concluir cada etapa, informar comandos de execução, resultado esperado e próximos passos.
