# Contas a pagar — regras do protótipo

Implementado em 07/11/2026 a pedido do responsável. Refere-se às contas e boletos da peixaria, não à cobrança de clientes. Estas decisões de implementação ainda devem ser validadas na entrevista; não representam práticas confirmadas da operação.

## Cadastro e situação

Cada conta tem identificador próprio, descrição (até 160 caracteres), vencimento e valor em centavos inteiros não negativos. Várias contas podem ter o mesmo vencimento. Não há parcelas, juros, recorrência ou pagamento parcial nesta versão.

Situação calculada: paga quando existe pagamento; vencida quando está sem pagamento e o vencimento é anterior a hoje; pendente nos demais casos. Vencimento hoje não é atraso. A data de referência usa America/Sao_Paulo. A consulta filtra por vencimento e situação; o total corresponde à lista filtrada, não necessariamente ao total em aberto.

## Pagamento e despesas sem dupla contagem

Registrar pagamento exige confirmação e data válida até hoje, podendo ser anterior ao vencimento. O registro da conta passa a conter `pagamento: { data: 'AAAA-MM-DD' }`. Não é criada uma segunda cópia em localStorage: o leitor de Despesas projeta cada conta paga como uma despesa vinculada, com `origemContaId` e ID `conta-UUID`.

Isso exige apenas uma escrita para pagar ou desfazer, evitando uma conta paga sem sua despesa por falha entre duas escritas. O Dashboard já consome o leitor de Despesas, portanto considera os pagamentos uma vez, pela data paga. Contas ainda em aberto não entram nas despesas.

Desfazer pagamento exige confirmação: a conta volta a ficar em aberto (ou vencida) e sua despesa vinculada deixa de compor os totais. Despesas cadastradas manualmente são preservadas. Uma nova baixa após desfazer gera novamente uma única projeção. Repetir pagamento de conta já paga é bloqueado no serviço.

Em Despesas, os pagamentos vinculados mostram Gerenciar conta em lugar de Editar. Para corrigir descrição, valor ou pagamento, desfazer a baixa, editar a conta e registrar pagamento novamente. Contas pagas não podem ser editadas ou excluídas diretamente. Contas em aberto permitem edição e exclusão com confirmação.

Não registrar o mesmo pagamento manualmente em Despesas. O protótipo impede duplicação gerada pelo seu próprio fluxo, mas não reconhece automaticamente que uma despesa manual anterior corresponde ao mesmo boleto. A conciliação com despesas já cadastradas é uma necessidade futura, antes de uso real.

## Organização

| Arquivo | Responsabilidade |
| --- | --- |
| `pages/ContasApagar.tsx` | Coordenar carregamento, edição, confirmações, mensagens e foco. |
| `components/contas/FormularioConta.tsx` | Campos e validação de cadastro/edição. |
| `components/contas/HistoricoContas.tsx` | Filtros, contador, total e listagem. |
| `components/contas/ItemConta.tsx` | Apresentar uma conta, sua situação e ações permitidas. |
| `components/contas/DialogoAcaoConta.tsx` | Confirmar pagamento, reversão e exclusão; data do pagamento. |
| `services/contasStorage.ts` | Validar transições, ler/gravar por `golfinho:demo:conta:UUID`. |
| `utils/contas.ts` | Validar estrutura e calcular situação/data de referência. |
| `types/contas.ts` | Entidade e contrato de cadastro. |
| `tests/contas.test.mjs` | Regras, pagamentos, reversões, integração e falhas. |

## Limites

Dados fictícios locais, sem servidor, autenticação, sincronização ou histórico de auditoria. Falhas de escrita mantêm o estado anterior; JSON inválido na leitura é preservado e ignorado, seguindo os módulos existentes. Abas concorrentes não têm transações nem controle de versão; o serviço relê a conta antes de cada ação, mas isso não garante isolamento. Para uso real, implementar transações, vínculos e restrições no banco, autorização e auditoria. Não usar este protótipo como controle financeiro definitivo.
