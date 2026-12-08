# Ideias para Próximos Updates — Golfinho Gestão

Registro de ideias e aprendizados reais de campo coletados em **01/12/2026**, para orientar evoluções futuras sem inflar o app nem mexer no que já está funcionando antes de validar o uso real.

## Contexto real observado com a família (fatos relatados)

- **Fechamento por foto + notificação + comprovante no WhatsApp** é o núcleo que gerou adoção imediata pelo pai.
- **Gráficos no Dashboard** ainda não são intuitivos para usuários mais velhos: ao mostrar o gráfico diário ao pai, ele teve dificuldade para interpretar.
- **Sazonalidade forte (verão):** o faturamento da peixaria concentra-se no verão; por isso, há interesse em cadastrar o histórico de **novembro e dezembro do ano passado** (via caderno/foto) para comparar o desempenho deste verão com o anterior.
- **Contas e despesas (rotina do Elian):** quem cuida dessa parte administrativa hoje é o Elian (provavelmente em planilha), num fluxo que já funciona para a contabilidade. Mudar um hábito que já funciona exige entregar valor muito claro primeiro; por isso faz mais sentido consolidar **Fechamentos** antes de propor centralização gradual.
- **Comunicação entre os sócios:** o alinhamento entre o pai e o tio hoje acontece trocando mensagens diretas no WhatsApp (sem grupo dedicado), o que reforça o valor do comprovante padronizado em imagem pronto para encaminhar.

---

## Backlog priorizado de ideias (para avaliar após uso real)

### 1. Aba dedicada de Análise de Temporada (Ano contra Ano + Card PNG + Relatório PDF)
- **Prioridade estratégica (atualizado em 04/12/2026):** acabar com o *"disse-me-disse"* de *"esse ano está muito pior / ano passado foi muito melhor"* trazendo dados reais sem poluir o `Início` simples feito para o dia a dia.
- **Pré-requisito de dados:** cadastrar o histórico de **dezembro do ano passado** (e em seguida **janeiro do ano passado**) via foto do caderno para comparar mês a mês e trecho a trecho com a temporada atual.
- **O que a aba de Análise deve entregar:**
  - Comparativo **ano contra ano (YoY)** em linguagem direta (*"Dezembro/2026 até o dia 15 está X% acima/abaixo do mesmo trecho de Dezembro/2025"*).
  - Leitura dos **melhores dias da semana**, média diária e evolução dos canais (Pix, Cartão, Dinheiro).
  - Espaço opcional de contexto/anotação do período (ex.: clima/chuva, feriados, movimento de praia) para explicar variações fora da curva.
  - Exportação pronta para os sócios: **Card PNG bonito para WhatsApp** e **relatório detalhado em PDF** da temporada.

### 2. Lembrete inteligente de fechamento (respeitando dias úteis, fins de semana e feriados)
Evitar quebrar o hábito quando alguém esquece de lançar o fechamento do dia:
- Aproveitar a estrutura já existente de **Web Push** + **GitHub Actions** (ou agendamento leve).
- Disparar aviso em horário configurável (ex.: 19h30/20h) **somente se ainda não houver fechamento registrado no dia**.
- **Regra essencial:** respeitar os **dias de funcionamento da peixaria** (fins de semana / dias em que a loja fecha) e ter opção simples para silenciar em feriados ou dias de folga.

### 3. Card padronizado em imagem (PNG) para resumo semanal e mensal
Extensão direta do comprovante diário que funcionou bem:
- Botão no Dashboard para gerar um **Card da Semana** ou **Card do Mês** em PNG, pronto para enviar no WhatsApp dos sócios.
- Mostrar Entradas (Pix / Cartão / Dinheiro), média por dia e, quando houver dados, comparativo com o mês anterior ou mesmo mês do ano passado.

### 4. Polimento visual dos botões de WhatsApp e telas mobile
- Revisar futuramente a identidade visual dos botões de compartilhamento/WhatsApp (ícone próprio, hierarquia de cores e espaçamentos) após observar como o pai e o tio interagem no dia a dia.

### 5. Retiradas, vales, diárias e salários da equipe (módulo futuro)
- Manter **Despesas** e **Contas a Pagar** congelados no layout atual (sem retrabalho prematuro); se o uso real confirmar que não são utilizados pela equipe, avaliar remover/substituir futuramente.
- Evolução futura planejada: módulo próprio de **Salários, vales, diárias e retiradas**, desenhado com cuidado via `/grill-me` antes de codar por envolver vários pormenores da rotina real da peixaria.

### 6. Visão comercial futura (*white-label* para pequenos comércios)
- O fluxo **foto do papel/cupom → conferência rápida → notificação → comprovante PNG no WhatsApp** atende dores comuns de açougues, padarias, quitandas, mercadinhos e pequenos comércios familiares.
- Futuro: parametrizar nome do comércio, cores e perfis por configuração para facilitar implantação para outros clientes sem duplicar código.

### 7. Aba de Posts para Instagram (pacote visual pronto + IA + agendamento)
- Ideia registrada em **04/12/2026**: criar uma aba no app com **templates visuais prontos** da Peixaria Golfinho (ex.: ofertas do dia, peixe fresco chegando, aviso de horário/feriado) para gerar a arte em PNG no tamanho do feed/stories + sugestão de legenda com IA.
- **Fase 1 (zero burocracia, alta viabilidade):** gerar a arte PNG + legenda pronta no próprio app (Canvas 2D + Gemini, igual ao comprovante do WhatsApp e à plaquinha do Wi-Fi), com botão para baixar/compartilhar direto no Instagram pelo celular.
- **Fase 2 (postagem e agendamento automático via Meta Graph API):** tecnicamente possível via **Instagram Graph API**, mas exige conta Instagram **Profissional/Comercial** vinculada a uma Página do Facebook, criação/revisão de app na Meta, renovação de tokens OAuth e hospedagem temporária da imagem em URL pública HTTPS (a API da Meta baixa a imagem por URL antes de publicar). Avaliar apenas se a Fase 1 gerar uso real recorrente.

### 8. Redesign de Despesas (padrão Dashboard/Fechamentos) e ordenação em 1 toque
- Ideia registrada em **08/12/2026** (após o Elian começar a lançar despesas reais em produção): adiar a troca visual para não mexer na tela enquanto ele ainda está se familiarizando com o fluxo atual.
- **Direção aprovada no mockup para projeção futura:**
  - Topo azul-marinho no mesmo padrão de **Dashboard** e **Fechamentos** com total exibido e atalhos rápidos (`Tirar foto de despesas`, `Galeria`, `+ Digitar manual`).
  - Busca rápida + pílulas clicáveis de ordenação em 1 toque (**Data ↓/↑** e **Valor ↓/↑**, invertendo ao tocar novamente) e filtro `De / Até` recolhido atrás de `Filtrar datas`.
  - **Regra definida pelo responsável:** manter os lançamentos **agrupados por mês** (com subtotal mensal), inclusive quando ordenados por valor.
- **Observações complementares de campo (08/12/2026):** avaliar futuramente se **Contas a pagar** faz sentido manter em destaque (contas recorrentes como luz variam de valor todo mês) e fazer ajustes finos na aba **Temporada** depois que a equipe se habituar ao uso.

### 9. Projeção sazonal inteligente na aba Temporada (respeitar picos de fim de mês/Natal/Réveillon)
- Insight real registrado em **08/12/2026**: a projeção linear simples (*média diária até hoje × dias do mês*) distorce a leitura no começo de dezembro, dando falso alarme de que o mês não vai bater a meta — porque na peixaria o grosso do faturamento de dezembro sempre concentra no final do mês (Natal e dia 31), há mais de 20 anos.
- **Direção técnica para evoluir quando formos mexer na aba Temporada:**
  - Quando existir histórico completo do mesmo mês no ano anterior, calcular a projeção **ponderada pela curva sazonal do ano anterior** (ex.: `total_fechado_ano_anterior × (total_atual_até_hoje / total_anterior_até_hoje)`), em vez de multiplicar a média fraca do início do mês por 31 dias.
  - Exibir claramente a leitura contextualizada (ex.: *"No ano passado, até o dia 08 representava X% do mês — mantendo o ritmo atual em relação ao mesmo trecho, dezembro caminha para..."*), deixando a projeção realmente fiel à realidade da peixaria.
