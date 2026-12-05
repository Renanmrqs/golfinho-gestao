import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const financeiroUrl = await modulo(new URL('../src/utils/financeiro.ts', import.meta.url))
const apiFinanceiraUrl = await modulo(new URL('../src/services/apiFinanceira.ts', import.meta.url))
const { ErroApiFinanceira } = await import(apiFinanceiraUrl)
const despesasApiUrl = await modulo(new URL('../src/services/despesasApi.ts', import.meta.url), [
  ["'../utils/financeiro'", JSON.stringify(financeiroUrl)],
  ["'./apiFinanceira'", JSON.stringify(apiFinanceiraUrl)],
])
const {
  converterDespesaApi,
  criarDespesa,
  dadosDespesaValidos,
  editarDespesa,
  excluirDespesa,
  listarDespesas,
} = await import(despesasApiUrl)

const baseApi = {
  id: '11111111-1111-4111-8111-111111111111',
  origem_conta_id: null,
  data: '2026-11-07',
  descricao: 'Embalagens fictícias',
  valor_centavos: 1050,
  versao: 1,
}

test('valida dados de cadastro e rejeita entradas inválidas ou inseguras', () => {
  assert.equal(dadosDespesaValidos({ data: '2026-11-07', descricao: '  Gelo  ', valorCentavos: 0 }), true)
  for (const invalido of [
    null,
    { data: '2026-02-30', descricao: 'Gelo', valorCentavos: 100 },
    { data: '2026-11-07', descricao: '   ', valorCentavos: 100 },
    { data: '2026-11-07', descricao: 'x'.repeat(161), valorCentavos: 100 },
    { data: '2026-11-07', descricao: 'Gelo', valorCentavos: -1 },
    { data: '2026-11-07', descricao: 'Gelo', valorCentavos: 0.5 },
    { data: '2026-11-07', descricao: 'Gelo', valorCentavos: Number.MAX_SAFE_INTEGER + 1 },
  ]) {
    assert.equal(dadosDespesaValidos(invalido), false)
    assert.rejects(() => criarDespesa(invalido))
  }
})

test('converte despesas manuais e projetadas de contas, rejeitando respostas malformadas', () => {
  assert.deepEqual(converterDespesaApi(baseApi), {
    id: baseApi.id,
    data: '2026-11-07',
    descricao: 'Embalagens fictícias',
    valorCentavos: 1050,
    versao: 1,
  })
  assert.deepEqual(converterDespesaApi({ ...baseApi, data: '2025-12-01', apenas_mes: true }), {
    id: baseApi.id,
    data: '2025-12-01',
    apenasMes: true,
    descricao: 'Embalagens fictícias',
    valorCentavos: 1050,
    versao: 1,
  })
  const contaId = '33333333-3333-4333-8333-333333333333'
  assert.deepEqual(converterDespesaApi({ ...baseApi, id: contaId, origem_conta_id: contaId }), {
    id: contaId,
    origemContaId: contaId,
    data: '2026-11-07',
    descricao: 'Embalagens fictícias',
    valorCentavos: 1050,
    versao: 1,
  })
  for (const ruim of [
    null,
    { ...baseApi, id: '' },
    { ...baseApi, data: '2026-02-30' },
    { ...baseApi, descricao: '   ' },
    { ...baseApi, valor_centavos: -1 },
    { ...baseApi, versao: 0 },
    { ...baseApi, origem_conta_id: 'id com espaco' },
  ]) {
    assert.throws(() => converterDespesaApi(ruim))
  }
})

test('listagem por período, criação, edição com versão e exclusão enviam contrato HTTP correto', async () => {
  const original = globalThis.fetch
  const chamadas = []
  try {
    globalThis.fetch = async (url, opcoes) => {
      chamadas.push({ url, opcoes })
      if (opcoes.method === 'GET') {
        return new Response(JSON.stringify([baseApi]), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (opcoes.method === 'POST') {
        return new Response(JSON.stringify(baseApi), {
          status: 201,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (opcoes.method === 'PUT') {
        return new Response(
          JSON.stringify({ ...baseApi, data: '2026-11-08', descricao: 'Ajustada', valor_centavos: 2000, versao: 2 }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }
      return new Response(null, { status: 204 })
    }

    const criada = await criarDespesa({ data: '2026-11-07', descricao: '  Embalagens fictícias  ', valorCentavos: 1050 })
    assert.equal(criada.versao, 1)

    const editada = await editarDespesa(criada, { data: '2026-11-08', descricao: '  Ajustada  ', valorCentavos: 2000 })
    assert.equal(editada.versao, 2)
    assert.equal(editada.data, '2026-11-08')

    await excluirDespesa(editada)
    const lista = await listarDespesas({ inicio: '2026-11-01', fim: '2026-11-30' })
    assert.equal(lista.length, 1)

    assert.equal(chamadas[0].url, '/api/v1/despesas')
    assert.equal(chamadas[0].opcoes.headers['X-Golfinho-Request'], '1')
    assert.deepEqual(JSON.parse(chamadas[0].opcoes.body), {
      data: '2026-11-07',
      apenas_mes: false,
      descricao: 'Embalagens fictícias',
      valor_centavos: 1050,
    })
    assert.equal(chamadas[1].url, `/api/v1/despesas/${baseApi.id}`)
    assert.deepEqual(JSON.parse(chamadas[1].opcoes.body), {
      data: '2026-11-08',
      apenas_mes: false,
      descricao: 'Ajustada',
      valor_centavos: 2000,
      versao: 1,
    })
    assert.equal(chamadas[2].url, `/api/v1/despesas/${baseApi.id}?versao=2`)
    assert.equal(chamadas[3].url, '/api/v1/despesas?inicio=2026-11-01&fim=2026-11-30')
  } finally {
    globalThis.fetch = original
  }
})

test('bloqueia edição e exclusão direta de despesas vinculadas a contas e propaga conflitos 409', async () => {
  const vinculada = {
    id: baseApi.id,
    origemContaId: baseApi.id,
    data: '2026-11-07',
    descricao: 'Conta paga',
    valorCentavos: 5000,
    versao: 2,
  }
  await assert.rejects(() => editarDespesa(vinculada, vinculada), /Contas a pagar/)
  await assert.rejects(() => excluirDespesa(vinculada), /conta de origem/)

  const original = globalThis.fetch
  try {
    globalThis.fetch = async () => new Response(
      JSON.stringify({ detail: 'A despesa foi alterada. Atualize a lista e tente novamente.' }),
      { status: 409, headers: { 'content-type': 'application/json' } },
    )
    const manual = { id: baseApi.id, data: '2026-11-07', descricao: 'Manual', valorCentavos: 100, versao: 1 }
    await assert.rejects(
      () => excluirDespesa(manual),
      (erro) => erro instanceof ErroApiFinanceira && erro.status === 409,
    )
  } finally {
    globalThis.fetch = original
  }
})
