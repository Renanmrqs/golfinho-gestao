import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const financeiroUrl = await modulo(new URL('../src/utils/financeiro.ts', import.meta.url))
const apiFinanceiraUrl = await modulo(new URL('../src/services/apiFinanceira.ts', import.meta.url))
const leitorUrl = await modulo(new URL('../src/services/leitorFotoApi.ts', import.meta.url), [
  ["'../utils/financeiro'", JSON.stringify(financeiroUrl)],
  ["'./apiFinanceira'", JSON.stringify(apiFinanceiraUrl)],
])

const { converterSugestoesDespesaApi, converterSugestoesFechamentoApi, lerFotoFechamentos } = await import(leitorUrl)

test('filtra sugestões válidas de despesas e fechamentos vindas da foto', async () => {
  const desp = converterSugestoesDespesaApi({
    despesas: [
      { data: '2026-11-28', descricao: '  Gelo escama ', valor_centavos: 12000 },
      { data: '2026-02-30', descricao: 'Data ruim', valor_centavos: 5000 },
      { data: '2026-11-28', descricao: '', valor_centavos: 5000 },
    ],
  })
  assert.equal(desp.length, 1)
  assert.equal(desp[0].descricao, 'Gelo escama')

  const fech = converterSugestoesFechamentoApi({
    fechamentos: [
      {
        data: '2026-11-27',
        apenas_total: true,
        dinheiro_centavos: 284000,
        pix_centavos: 0,
        cartao_centavos: 0,
        total_centavos: 284000,
      },
    ],
  })
  assert.equal(fech.length, 1)
  assert.equal(fech[0].apenasTotal, true)

  const original = globalThis.fetch
  try {
    let corpoEnviado = null
    globalThis.fetch = async (url, opcoes) => {
      assert.equal(url, '/api/v1/ia/ler-foto')
      assert.equal(opcoes.method, 'POST')
      corpoEnviado = JSON.parse(opcoes.body)
      return new Response(
        JSON.stringify({
          tipo: 'fechamentos',
          fechamentos: [
            {
              data: '2025-12-26',
              apenas_total: true,
              dinheiro_centavos: 195000,
              pix_centavos: 0,
              cartao_centavos: 0,
              total_centavos: 195000,
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    }
    const resultado = await lerFotoFechamentos('image/jpeg', 'YWJjZGVmZ2hpamtsbW5vcA==', {
      mesReferencia: '2025-12',
      contexto: 'Folha de dezembro de 2025',
    })
    assert.equal(resultado.length, 1)
    assert.equal(resultado[0].totalCentavos, 195000)
    assert.equal(corpoEnviado.mes_referencia, '2025-12')
    assert.equal(corpoEnviado.contexto, 'Folha de dezembro de 2025')
  } finally {
    globalThis.fetch = original
  }
})
