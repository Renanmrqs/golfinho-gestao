# Instruções para o Codex — Golfinho Gestão

## Objetivo
Desenvolver um MVP de gestão financeira simples para a Peixaria Golfinho, um pequeno comércio familiar. O produto deve ser agradável visualmente, responsivo e fácil de usar por pessoas sem formação técnica. Priorizar utilidade real e entrega incremental; não construir um ERP completo.

## Organização do repositório
Usar um único repositório (monorepo): `frontend/` para React e, quando necessário, `backend/` para FastAPI. Manter `docs/` para requisitos e decisões. Não criar estruturas ou abstrações sem necessidade. Ler `docs/PROJETO.md` antes de implementar funcionalidades.

## Stack planejada
- Frontend: React, TypeScript, Vite e Tailwind CSS.
- Backend futuro: Python, FastAPI e PostgreSQL.
- Sprint 1: somente frontend; dados fictícios e persistência local temporária (localStorage), explicitamente identificados como demonstração.

## Diretrizes de implementação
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
