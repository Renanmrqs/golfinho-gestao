import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const financeiroUrl = await modulo(new URL('../src/utils/financeiro.ts', import.meta.url))
const utilsContasUrl = await modulo(new URL('../src/utils/contas.ts', import.meta.url), [
  ["'./financeiro'", JSON.stringify(financeiroUrl)],
])
const resumoUrl = await modulo(new URL('../src/utils/resumoDashboard.ts', import.meta.url), [
  ["'./financeiro'", JSON.stringify(financeiroUrl)],
])
const apiFinanceiraUrl = await modulo(new URL('../src/services/apiFinanceira.ts', import.meta.url))
const contasApiUrl = await modulo(new URL('../src/services/contasApi.ts', import.meta.url), [
  ["'../utils/contas'", JSON.stringify(utilsContasUrl)],
  ["'../utils/financeiro'", JSON.stringify(financeiroUrl)],
  ["'./apiFinanceira'", JSON.stringify(apiFinanceiraUrl)],
])
const despesasApiUrl = await modulo(new URL('../src/services/despesasApi.ts', import.meta.url), [
  ["'../utils/financeiro'", JSON.stringify(financeiroUrl)],
  ["'./apiFinanceira'", JSON.stringify(apiFinanceiraUrl)],
])

const { situacaoConta, dadosContaValidos } = await import(utilsContasUrl)
const { resumirDashboard } = await import(resumoUrl)
const {
  converterContaApi,
  criarConta,
  desfazerPagamentoConta,
  editarConta,
  excluirConta,
  listarContas,
  pagarConta,
} = await import(contasApiUrl)
const { converterDespesaApi } = await import(despesasApiUrl)

const contaApiAberta = {
  id: '44444444-4444-4444-8444-444444444444',
  descricao: 'Energia fictícia',
  vencimento: '2026-01-10',
  valor_centavos: 10000,
  situacao: 'vencida',
  pago_em_data: null,
  versao: 1,
}

test('vencimento hoje é pendente; antes de hoje é vencida e pagamento prevalece', () => {
  const conta = converterContaApi(contaApiAberta)
  assert.equal(situacaoConta(conta, '2026-01-10'), 'pendente')
  assert.equal(situacaoConta(conta, '2026-01-11'), 'vencida')
  assert.equal(situacaoConta({ ...conta, pagamento: { data: '2026-01-10' } }, '2026-01-11'), 'paga')
})

test('valida entradas de conta e respostas da API, rejeitando dados malformados', () => {
  assert.equal(dadosContaValidos({ descricao: '  Água  ', vencimento: '2026-01-10', valorCentavos: 0 }), true)
  for (const invalido of [
    { descricao: '   ', vencimento: '2026-01-10', valorCentavos: 100 },
    { descricao: 'x'.repeat(161), vencimento: '2026-01-10', valorCentavos: 100 },
    { descricao: 'Água', vencimento: '2026-02-30', valorCentavos: 100 },
    { descricao: 'Água', vencimento: '2026-01-10', valorCentavos: -1 },
    { descricao: 'Água', vencimento: '2026-01-10', valorCentavos: 1.5 },
    { descricao: 'Água', vencimento: '2026-01-10', valorCentavos: Number.MAX_SAFE_INTEGER + 1 },
  ]) {
    assert.equal(dadosContaValidos(invalido), false)
  }

  for (const respostaRuim of [
    null,
    { ...contaApiAberta, id: '' },
    { ...contaApiAberta, vencimento: '2026-02-30' },
    { ...contaApiAberta, pago_em_data: '2026-02-30' },
    { ...contaApiAberta, versao: 0 },
  ]) {
    assert.throws(() => converterContaApi(respostaRuim))
  }
})

test('fluxo HTTP de criar, editar, pagar, projetar no Dashboard, desfazer e excluir conta', async () => {
  const original = globalThis.fetch
  const chamadas = []
  try {
    globalThis.fetch = async (url, opcoes) => {
      chamadas.push({ url, opcoes })
      if (opcoes.method === 'POST' && url === '/api/v1/contas-pagar') {
        return new Response(JSON.stringify(contaApiAberta), {
          status: 201,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (opcoes.method === 'PUT') {
        return new Response(JSON.stringify({ ...contaApiAberta, valor_centavos: 12000, versao: 2 }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (opcoes.method === 'POST' && url.endsWith('/pagamento')) {
        return new Response(
          JSON.stringify({ ...contaApiAberta, valor_centavos: 12000, pago_em_data: '2026-01-10', situacao: 'paga', versao: 3 }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }
      if (opcoes.method === 'DELETE' && url.includes('/pagamento?')) {
        return new Response(
          JSON.stringify({ ...contaApiAberta, valor_centavos: 12000, pago_em_data: null, versao: 4 }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }
      if (opcoes.method === 'DELETE') {
        return new Response(null, { status: 204 })
      }
      return new Response(JSON.stringify([contaApiAberta]), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }

    const criada = await criarConta({ descricao: '  Energia fictícia  ', vencimento: '2026-01-10', valorCentavos: 10000 })
    assert.equal(criada.pagamento, null)

    const editada = await editarConta(criada, { descricao: 'Energia fictícia', vencimento: '2026-01-10', valorCentavos: 12000 })
    assert.equal(editada.versao, 2)

    const paga = await pagarConta(editada, '2026-01-10')
    assert.deepEqual(paga.pagamento, { data: '2026-01-10' })
    assert.equal(paga.versao, 3)

    // Projeção da conta paga como despesa alimenta o Dashboard sem duplicar.
    const despesaProjetada = converterDespesaApi({
      id: paga.id,
      origem_conta_id: paga.id,
      data: '2026-01-10',
      descricao: paga.descricao,
      valor_centavos: paga.valorCentavos,
      versao: paga.versao,
    })
    assert.equal(resumirDashboard([], [despesaProjetada]).diferencaCentavos, -12000)

    // Conta paga bloqueia nova baixa, edição e exclusão antes de desfazer pagamento.
    await assert.rejects(() => pagarConta(paga, '2026-01-10'), /já está paga/)
    await assert.rejects(() => editarConta(paga, { descricao: 'X', vencimento: '2026-01-10', valorCentavos: 1 }), /Desfaça/)
    await assert.rejects(() => excluirConta(paga), /Desfaça/)

    const reaberta = await desfazerPagamentoConta(paga)
    assert.equal(reaberta.pagamento, null)
    assert.equal(reaberta.versao, 4)
    await assert.rejects(() => desfazerPagamentoConta(reaberta), /já está pendente/)
    await assert.rejects(() => pagarConta(reaberta, '9999-12-31'), /data de pagamento/)

    await excluirConta(reaberta)
    assert.equal((await listarContas()).length, 1)

    assert.equal(chamadas[2].url, `/api/v1/contas-pagar/${contaApiAberta.id}/pagamento`)
    assert.deepEqual(JSON.parse(chamadas[2].opcoes.body), { data: '2026-01-10', versao: 2 })
    assert.equal(chamadas[3].url, `/api/v1/contas-pagar/${contaApiAberta.id}/pagamento?versao=3`)
    assert.equal(chamadas[4].url, `/api/v1/contas-pagar/${contaApiAberta.id}?versao=4`)
  } finally {
    globalThis.fetch = original
  }
})
