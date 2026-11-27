# API de Despesas

A API registra despesas manuais. Todas as rotas exigem sessão válida e perfil
ativo. Para POST, PUT e DELETE, envie também a origem configurada e
`X-Golfinho-Request: 1`. O fluxo de sessão está em [API-ACESSO.md](API-ACESSO.md).

| Método e caminho | Entrada | Sucesso |
| --- | --- | --- |
| GET `/api/v1/despesas` | `inicio` e `fim` opcionais, ambos inclusivos | 200 com despesas ativas em ordem decrescente de data |
| POST `/api/v1/despesas` | `data`, `descricao` e `valor_centavos` | 201 com a despesa |
| PUT `/api/v1/despesas/{id}` | Campos de cadastro e a `versao` consultada | 200 com a despesa atualizada |
| DELETE `/api/v1/despesas/{id}?versao=1` | Versão consultada na query | 204 |

```json
{
  "data": "2026-11-26",
  "descricao": "Despesa fictícia",
  "valor_centavos": 3500
}
```

A descrição tem de 1 a 160 caracteres após remover espaços nas pontas. Datas
usam AAAA-MM-DD e o valor aceita inteiros de zero a 9.007.199.254.740.991
centavos. Pode haver várias despesas na mesma data, e a data pode mudar na
edição. A resposta inclui também `id`, `origem_conta_id`, `versao`,
`criado_por_id`, `atualizado_por_id`, `criado_em` e `atualizado_em`.

Nas despesas manuais, `origem_conta_id` é `null`. Na consulta `GET /api/v1/despesas`,
as contas ativas pagas no período também são retornadas uma única vez pela data do
pagamento (`pago_em_data`), com `origem_conta_id` preenchido com o ID da conta.
Despesas derivadas de contas pagas não podem ser editadas ou excluídas diretamente
nesta rota (`409`); o gerenciamento ocorre em [API-CONTAS-A-PAGAR.md](API-CONTAS-A-PAGAR.md).

Versão desatualizada retorna 409. Uma despesa ausente ou excluída retorna 404
em edição e exclusão. Dados ou períodos inválidos retornam 422. A exclusão
lógica retira a despesa da listagem e preserva o registro. Cada gravação
confirma a despesa e seu evento de histórico na mesma transação.

A migração `0003` cria `despesas` e `eventos_despesa`.
