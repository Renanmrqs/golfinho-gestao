# Golfinho Gestão — Contexto e requisitos do MVP

**Status:** MVP 100% concluído e publicado em HTTPS na Vercel (`https://golfinho-gestao.vercel.app`) integrado ao PostgreSQL no Neon. Apresentado ao pai do responsável em 27/11/2026, que avaliou que a equipe não adotará a ferramenta na rotina atual da peixaria; projeto encerrado como entrega completa de extensão universitária e portfólio técnico. Ver `ANDAMENTO.md`.

Atualização de 27/11/2026: acesso e seleção de perfil (Renan, Jean, Vonei ou Elian) e todos os quatro módulos financeiros no React já operam conectados à API ([API-ACESSO.md](API-ACESSO.md), [API-FECHAMENTOS.md](API-FECHAMENTOS.md), [API-DESPESAS.md](API-DESPESAS.md) e [API-CONTAS-A-PAGAR.md](API-CONTAS-A-PAGAR.md)), sem armazenamento financeiro em `localStorage`.
**Tipo:** projeto de extensão universitária (Unisul / DreamShaper) e possível produto real.
**Organização parceira:** Peixaria Golfinho, pequeno comércio familiar de aproximadamente 20 anos de atuação.
**Nome de trabalho:** Golfinho Gestão.

## 1. Problema e contexto
A peixaria utiliza processos simples e manuais para organizar informações financeiras. O PDV National Sistemas é usado para vendas e relatórios; durante o fechamento diário, são conferidos os recebimentos por dinheiro, Pix e cartão, mas o caderno registra apenas o faturamento total do dia. Despesas e outros controles também são anotados em papel.

O objetivo **não é substituir o PDV nem desconsiderar a rotina atual**. Queremos oferecer uma ferramenta acessível para registrar, consultar e analisar informações sem aumentar o trabalho operacional.

As entrevistas e a observação participante ainda serão realizadas. Parte das necessidades abaixo é hipótese inicial e deve ser validada com a família e com quem executa a operação.

## 2. Usuários e princípios
- Pessoas responsáveis pela administração e pelo fechamento da peixaria.
- Uso em celular e computador.
- Cadastro rápido, textos claros, poucos campos obrigatórios e feedback de ações.
- Interface visualmente moderna, mas sem excesso de gráficos ou configurações.
- Valorizar o que já funciona na rotina atual.

## 3. Identidade visual — referência inicial
Direção visual: SaaS moderno com sidebar azul-marinho, detalhes em azul-oceano/turquesa, fundo claro, cards brancos, tipografia legível, espaçamento generoso e gráficos objetivos. Responsividade é requisito desde o início. Protótipo conversacional v0.1 aprovado como **referência de estilo**, não como código-fonte obrigatório.

Em 09/11/2026, o responsável considerou a interface atual genérica e pediu uma identidade mais própria. Revisão visual adiada para um bloco futuro; a direção inicial acima não representa aprovação definitiva do visual atual. Não misturar redesign com a construção inicial da API.

## 4. Módulos

### 4.1 Dashboard
- Mostrar faturamento registrado no período.
- Mostrar despesas registradas no período.
- Exibir indicador derivado claramente rotulado, por exemplo `Faturamento - despesas registradas`, **sem chamar de lucro líquido ou saldo de caixa**.
- Mostrar lançamentos recentes e evolução por período quando houver dados suficientes.
- Não misturar séries históricas fictícias com lançamentos reais sem aviso.

### 4.2 Fechamento diário — prioridade da Sprint 1
Campos: `data`, `dinheiro`, `pix`, `cartao` e `total` calculado.
**Fórmula:** `total = dinheiro + pix + cartao`.

Regras:
- Cartão é um campo único; não separar crédito/débito.
- Valores não negativos; campos vazios tratados com cuidado.
- Uma data corresponde a um fechamento no MVP.
- Permitir consultar e editar fechamentos anteriores.
- Permitir excluir um fechamento cadastrado por engano, com confirmação da data e do total e opção de cancelar (solicitado pelo responsável em 07/11/2026). Atualizar histórico e indicadores; encerrar a edição se o registro excluído estiver aberto.
- Total não é digitado manualmente.
- Na fase inicial, salvar no navegador apenas como protótipo; avisar que esses dados podem ser perdidos e não devem ser usados para controle financeiro real.

### 4.3 Despesas
- Registro básico: data, descrição, valor.
- Possíveis campos a validar: categoria, pago/pendente e observações.
- Listagem, edição e filtros por período.

### 4.4 Contas a pagar — etapa posterior
- Descrição, valor, vencimento e status.
- Evitar dupla contagem quando uma conta for paga e também aparecer em despesas; regra a definir antes da implementação definitiva.
- Regra proposta e implementada no protótipo em 07/11/2026: pagamento confirmado gera despesa vinculada derivada da conta; desfazer a baixa retira essa despesa dos totais. Conta paga precisa ter pagamento desfeito antes de editar/excluir. Ver [CONTAS-A-PAGAR.md](CONTAS-A-PAGAR.md); validar na entrevista antes de uso real.

## 5. Fora do escopo inicial
- PDV completo ou emissão fiscal.
- Importação automática do National Sistemas sem confirmação técnica.
- Folha de pagamento, salários, vales e retiradas de sócios.
- Gestão de fiado.
- SaaS multiempresa e faturamento de assinaturas.
- Relatórios contábeis ou cálculo de lucro contábil.

Essas ideias podem entrar em um backlog futuro após validação do uso real.

### 5.1 Evoluções pós-MVP mapeadas em 28/11/2026
Contexto familiar e operacional confirmado pelo responsável: os **sócios** da peixaria são o pai e o tio do responsável, e quem cuida da operação administrativa no dia a dia é o primo (**Elian**). Na rotina com o Elian, o núcleo prático de valor diário está em **Fechamentos diários** e **Despesas** (mantendo o cadastro de despesas enxuto, sem obrigar preenchimento de categorias); **Contas a pagar** permanece como módulo complementar caso se mostre prático no uso.

Itens priorizados para evolução incremental:
1. **Polimento de produto, PWA instalável no celular e acesso contínuo** *(concluído em 28/11/2026)*.
2. **Gráfico de evolução (diária/mensal) e comparativo com o período anterior no Dashboard** *(concluído em 28/11/2026)*.
3. **Busca rápida por descrição em Despesas e exportação do período no Dashboard** (resumo pronto para WhatsApp dos sócios, planilha CSV compatível com Excel PT-BR e impressão/PDF limpa) *(concluído em 28/11/2026)*.
4. **Histórico de alterações e autoria visíveis na interface** (expondo os eventos de criação, edição e exclusão já gravados no banco) *(concluído em 28/11/2026)*.
5. **Fechamento com opção `"Só o total (caderno)"` e leitura inteligente por foto via IA leve (Gemini Flash)** *(concluído em 28/11/2026 — requer apenas configurar `GEMINI_API_KEY` gratuita no ambiente para uso da câmera)*:
   - Permitir fotografar a folha do caderno de despesas ou cupons/comprovantes pelo celular (com compressão no navegador e sem armazenar a foto no banco), gerando uma lista pré-preenchida para **conferência humana rápida em lote** antes de salvar.
   - Avaliar extensão também para **Fechamentos**, considerando a limitação histórica real do papel da peixaria: os registros antigos em papel pequeno guardam apenas o **faturamento total** diário (sem divisão entre Dinheiro, Pix e Cartão), enquanto novos comprovantes do PDV trazem os três canais.
6. **Ideias futuras pós-validação em campo (registradas em 28/11/2026 — não implementar antes de testar o uso real):**
   - **Notificações Push nos celulares da equipe (Web Push / VAPID via PWA):** disparar alerta automático nos aparelhos cadastrados dos 4 perfis sempre que alguém registrar (ou editar) o fechamento diário — ex.: *"Elian registrou o fechamento de hoje — Total: R$ ..."* (avaliando com os sócios se o valor aparece direto na notificação da tela bloqueada ou apenas ao tocar). Viável gratuitamente sobre o `sw.js` já existente (Android e iOS com o app adicionado à Tela de Início).
   - **Enxugamento do Dashboard para usuários mais velhos:** após período de teste real, avaliar ocultar filtros manuais de datas (`De / Até`), remover botão de impressão e manter na frente apenas atalhos grandes de período + botão de resumo no WhatsApp, além de suavizar o tom turquesa caso desejado.
   - **Configuração por estabelecimento ("white-label" simples):** parametrizar nome/cores da loja caso surja oportunidade comercial em outros pequenos comércios.
   - **Pagamentos e retiradas da equipe (rascunho registrado em 30/11/2026 — aguardar validação de uso real e prototipar em branch separada se aprovado):** aba enxuta para registrar pagamentos individuais (diárias de ajuda, salários, vales ou retiradas — ex.: pessoa, data, valor, meio Pix/Dinheiro, tipo e observação como *"4 dias de ajuda no mês"*). Decisões em aberto antes de implementar: (1) se entra nas Saídas/Despesas do Dashboard sem dupla contagem ou fica em visão separada das despesas operacionais; (2) regra de privacidade/visibilidade entre os 4 perfis; (3) manter escopo simples sem virar folha de pagamento/ERP.

## 6. Arquitetura proporcional ao projeto
**Monorepo:**

```text
golfinho-gestao/
├── frontend/          # React + TypeScript + Vite + Tailwind
├── backend/           # FastAPI, SQLAlchemy, Alembic e PostgreSQL de desenvolvimento
├── docs/
│   └── PROJETO.md
├── AGENTS.md
├── .gitignore
└── README.md
```

A fundação de `backend/` foi criada em 09/11/2026: rotas de saúde, configuração, modelos e migração inicial. Docker local indisponível por virtualização; continuidade pelo Neon de desenvolvimento. Em 19/11, migração 0002 de acesso aplicada e conferida com Alembic current/check. Para dados reais no futuro: concluir API financeira, integração, validações no servidor e configuração de acesso. Avaliar hospedagem, backups, restauração e segurança antes de uso operacional.

## 7. Sprint 1 — definição de pronto
- Aplicação React inicia localmente.
- Layout responsivo com navegação entre Dashboard e Fechamentos.
- Dashboard visualmente alinhado ao protótipo aprovado.
- Formulário de fechamento calcula o total automaticamente.
- É possível salvar, listar e editar um fechamento por data usando armazenamento local temporário.
- Estados vazios e entradas inválidas tratados.
- Dados de demonstração identificados; sem dados financeiros reais.
- README com instruções para rodar localmente.

## 8. Questões para validar na visita presencial
1. Como é feito o fechamento e de onde vêm os valores de dinheiro, Pix e cartão?
2. Existe alguma diferença entre valor vendido no PDV e valor efetivamente recebido?
3. Como são feitas correções de fechamentos anteriores?
4. Quais despesas precisam ser registradas e consultadas com mais frequência?
5. Como são acompanhados boletos e contas pagas?
6. O que seria útil visualizar na tela inicial, sem aumentar o trabalho?

**Nota acadêmica:** registrar respostas reais, observações e evidências da visita separadamente; não apresentar hipóteses como falas de entrevistados.
