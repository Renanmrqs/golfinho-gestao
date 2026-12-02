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

### 1. Análises em linguagem humana ("frases diretas", sem depender de gráfico)
Substituir ou complementar gráficos com frases curtas e fáceis de entender para os sócios:
- Comparativo do dia: *"Hoje ficou 14% acima da média dos últimos 30 dias"* ou *"Melhor terça-feira do mês"*.
- Comparativo sazonal **ano contra ano (YoY)** quando houver histórico cadastrado: *"Dezembro/2026 até o dia 15 está 18% acima do mesmo período de Dezembro/2025"*.
- Ideal para acompanhar a temporada de verão sem precisar interpretar eixos ou barras.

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

### 5. Retiradas, vales e diárias da equipe (mantido em espera)
- Aba enxuta separada das despesas operacionais (conforme rascunho em `PROJETO.md`), apenas se a equipe sentir necessidade após consolidar os fechamentos.

### 6. Visão comercial futura (*white-label* para pequenos comércios)
- O fluxo **foto do papel/cupom → conferência rápida → notificação → comprovante PNG no WhatsApp** atende dores comuns de açougues, padarias, quitandas, mercadinhos e pequenos comércios familiares.
- Futuro: parametrizar nome do comércio, cores e perfis por configuração para facilitar implantação para outros clientes sem duplicar código.
