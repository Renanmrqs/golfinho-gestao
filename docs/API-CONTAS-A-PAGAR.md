# API de Contas a Pagar

A API registra as contas e boletos da peixaria (não cobrança de clientes). Todas as
rotas exigem sessão válida e perfil ativo. Para POST, PUT e DELETE, envie também a
origem configurada e `X-Golfinho-Request: 1`. O fluxo de sessão está em
[API-ACESSO.md](API-ACESSO.md).

| Método e caminho | Entrada | Sucesso |
| --- | --- | --- |
| GET `/api/v1/contas-pagar` | `inicio`, `fim` (vencimento, inclusivos) e `situacao` (`pendente`, `vencida`, `paga`) opcionais | 200 com contas ativas por vencimento crescente |
| GET `/api/v1/contas-pagar/{id}` | ID da conta ativa | 200 com a conta |
| POST `/api/v1/contas-pagar` | `descricao`, `vencimento` e `valor_centavos` | 201 com a conta em aberto |
| PUT `/api/v1/contas-pagar/{id}` | Campos de cadastro e `versao` consultada | 200 com a conta atualizada |
| POST `/api/v1/contas-pagar/{id}/pagamento` | `data` (até hoje em `America/Sao_Paulo`) e `versao` | 200 com a conta paga |
| DELETE `/api/v1/contas-pagar/{id}/pagamento?versao=1` | Versão consultada na query | 200 com a conta reaberta |
| DELETE `/api/v1/contas-pagar/{id}?versao=1` | Versão consultada na query | 204 |

```json
{
  "descricao": "Fornecedor de gelo fictício",
  "vencimento": "2026-11-30",
  "valor_centavos": 15000
}
```

## Regras e respostas

- `descricao`: 1 a 160 caracteres após remover espaços nas pontas.
- `vencimento` e `data` de pagamento: formato `AAAA-MM-DD`. Pagamento aceita datas até hoje no fuso de Brasília (`UTC-03:00`), inclusive anteriores ao vencimento; datas futuras retornam `422`.
- `valor_centavos`: inteiro de `0` a `9.007.199.254.740.991`.
- `situacao` calculada na leitura: `paga` quando `pago_em_data` está preenchida; `vencida` quando em aberto com `vencimento < hoje`; `pendente` quando em aberto com `vencimento >= hoje` (vencer hoje não é atraso).
- A resposta inclui `id`, `descricao`, `vencimento`, `valor_centavos`, `situacao`, `pago_em_data`, `pago_por_id`, `pago_registrado_em`, `versao`, `criado_por_id`, `atualizado_por_id`, `criado_em` e `atualizado_em`.

## Pagamento e vínculo com Despesas sem dupla contagem

- Pagar ou desfazer pagamento altera somente `contas_pagar` (e grava o evento correspondente na mesma transação), evitando cópias órfãs.
- `GET /api/v1/despesas` projeta automaticamente cada conta ativa paga no período filtrado (usando `pago_em_data` como `data` e preenchendo `origem_conta_id` com o `id` da conta). Contas em aberto não entram nas despesas.
- Contas pagas não podem ser editadas ou excluídas diretamente (`409`); também não podem ser alteradas ou excluídas por `/api/v1/despesas/{id}` (`409`). Para corrigir ou remover uma conta paga, desfaça o pagamento antes.
- Versão desatualizada, tentativa de pagar conta já paga ou desfazer pagamento de conta em aberto retornam `409`. Conta inexistente ou excluída retorna `404`.
- A migração `0004` cria `contas_pagar` e `eventos_conta_pagar`.
