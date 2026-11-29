import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const financeiroUrl = await modulo(new URL('../src/utils/financeiro.ts', import.meta.url))
const { dataValida, paraCentavos, somarCentavos } = await import(financeiroUrl)
const apiFinanceiraUrl = await modulo(new URL('../src/services/apiFinanceira.ts', import.meta.url))
const { aoPerderAutorizacao, ErroApiFinanceira } = await import(apiFinanceiraUrl)
const fechamentosApiUrl = await modulo(new URL('../src/services/fechamentosApi.ts', import.meta.url), [
  ["'../utils/financeiro'", JSON.stringify(financeiroUrl)],
  ["'./apiFinanceira'", JSON.stringify(apiFinanceiraUrl)],
])
const {
  buscarFechamentoPorData,
  converterFechamentoApi,
  criarFechamento,
  editarFechamento,
  excluirFechamento,
  listarFechamentos,
} = await import(fechamentosApiUrl)

const respostaValida = {
  id: '22222222-2222-4222-8222-222222222222',
  data: '2026-11-07',
  dinheiro_centavos: 1000,
  pix_centavos: 2000,
  cartao_centavos: 3000,
  total_centavos: 6000,
  versao: 1,
}

test('datas reais, bissextos e formato estrito', () => {
  for (const data of ['2024-02-29', '2026-11-07']) assert.equal(dataValida(data), true)
  for (const data of ['', '0000-01-01', '2026-02-29', '2026-04-31', '2026-13-01', '07/11/2026']) {
    assert.equal(dataValida(data), false)
  }
})

test('centavos exatos, campos inválidos e limites seguros', () => {
  assert.equal(paraCentavos('0.10'), 10)
  assert.equal(paraCentavos('10,01'), 1001)
  assert.equal(somarCentavos([paraCentavos('0.10'), paraCentavos('0.20')]), 30)
  for (const texto of ['', '-1', '1.001', 'NaN', '1e3', '90071992547410']) assert.equal(paraCentavos(texto), null)
  assert.equal(somarCentavos([Number.MAX_SAFE_INTEGER, 1]), null)
})

test('converte contrato da API e rejeita payloads inconsistentes ou soma insegura', () => {
  assert.deepEqual(converterFechamentoApi(respostaValida), {
    id: respostaValida.id,
    data: '2026-11-07',
    dinheiroCentavos: 1000,
    pixCentavos: 2000,
    cartaoCentavos: 3000,
    versao: 1,
  })
  assert.deepEqual(
    converterFechamentoApi({
      ...respostaValida,
      dinheiro_centavos: 6000,
      pix_centavos: 0,
      cartao_centavos: 0,
      apenas_total: true,
    }),
    {
      id: respostaValida.id,
      data: '2026-11-07',
      dinheiroCentavos: 6000,
      pixCentavos: 0,
      cartaoCentavos: 0,
      apenasTotal: true,
      versao: 1,
    },
  )
  assert.throws(() =>
    converterFechamentoApi({ ...respostaValida, apenas_total: true }),
  )
  for (const invalido of [
    null,
    { ...respostaValida, id: '' },
    { ...respostaValida, data: '2026-02-30' },
    { ...respostaValida, versao: 0 },
    { ...respostaValida, dinheiro_centavos: -1 },
    { ...respostaValida, dinheiro_centavos: Number.MAX_SAFE_INTEGER },
    { ...respostaValida, total_centavos: 9999 },
  ]) {
    assert.throws(() => converterFechamentoApi(invalido))
  }
})

test('listagem, busca por data, criação, edição e exclusão enviam credenciais e cabeçalho CSRF', async () => {
  const original = globalThis.fetch
  const chamadas = []
  try {
    globalThis.fetch = async (url, opcoes) => {
      chamadas.push({ url, opcoes })
      if (opcoes.method === 'GET') {
        return new Response(JSON.stringify([respostaValida]), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (opcoes.method === 'POST') {
        return new Response(JSON.stringify(respostaValida), {
          status: 201,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (opcoes.method === 'PUT') {
        return new Response(JSON.stringify({ ...respostaValida, pix_centavos: 5000, total_centavos: 9000, versao: 2 }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response(null, { status: 204 })
    }

    const criado = await criarFechamento({
      data: '2026-11-07',
      dinheiroCentavos: 1000,
      pixCentavos: 2000,
      cartaoCentavos: 3000,
    })
    assert.equal(criado.versao, 1)

    const porData = await buscarFechamentoPorData('2026-11-07')
    assert.equal(porData?.id, respostaValida.id)

    const editado = await editarFechamento(criado.id, criado.versao, {
      data: '2026-11-08',
      dinheiroCentavos: 1000,
      pixCentavos: 5000,
      cartaoCentavos: 3000,
    })
    assert.equal(editado.versao, 2)
    assert.equal(editado.pixCentavos, 5000)

    await excluirFechamento(editado.id, editado.versao)
    assert.equal((await listarFechamentos()).length, 1)

    assert.equal(chamadas[0].url, '/api/v1/fechamentos')
    assert.equal(chamadas[0].opcoes.credentials, 'include')
    assert.equal(chamadas[0].opcoes.headers['X-Golfinho-Request'], '1')
    assert.deepEqual(JSON.parse(chamadas[0].opcoes.body), {
      data: '2026-11-07',
      dinheiro_centavos: 1000,
      pix_centavos: 2000,
      cartao_centavos: 3000,
    })
    assert.equal(chamadas[1].url, '/api/v1/fechamentos?inicio=2026-11-07&fim=2026-11-07')
    assert.equal(chamadas[1].opcoes.headers['X-Golfinho-Request'], undefined)
    assert.equal(chamadas[2].url, `/api/v1/fechamentos/${respostaValida.id}`)
    assert.deepEqual(JSON.parse(chamadas[2].opcoes.body), {
      data: '2026-11-08',
      dinheiro_centavos: 1000,
      pix_centavos: 5000,
      cartao_centavos: 3000,
      versao: 1,
    })
    assert.equal(chamadas[3].url, `/api/v1/fechamentos/${respostaValida.id}?versao=2`)
    assert.equal(chamadas[3].opcoes.headers['X-Golfinho-Request'], '1')

    await criarFechamento(
      { data: '2026-11-09', dinheiroCentavos: 100, pixCentavos: 0, cartaoCentavos: 0 },
      { notificar: false },
    )
    assert.equal(chamadas[chamadas.length - 1].url, '/api/v1/fechamentos?notificar=false')

    await editarFechamento(respostaValida.id, 1, {
      data: '2026-11-09',
      dinheiroCentavos: 0,
      pixCentavos: 5000,
      cartaoCentavos: 4000,
      apenasTotal: false,
    })
    assert.deepEqual(JSON.parse(chamadas[chamadas.length - 1].opcoes.body), {
      data: '2026-11-09',
      dinheiro_centavos: 0,
      pix_centavos: 5000,
      cartao_centavos: 4000,
      apenas_total: false,
      versao: 1,
    })
  } finally {
    globalThis.fetch = original
  }
})

test('conflitos 409/404, notificação de sessão expirada e erros internos sanitizados', async () => {
  const original = globalThis.fetch
  const perdidas = []
  const cancelar = aoPerderAutorizacao((status) => perdidas.push(status))
  try {
    globalThis.fetch = async () => new Response(
      JSON.stringify({ detail: 'Já existe um fechamento nesta data. Abra o registro para editar.' }),
      { status: 409, headers: { 'content-type': 'application/json' } },
    )
    await assert.rejects(
      criarFechamento({ data: '2026-11-07', dinheiroCentavos: 10, pixCentavos: 20, cartaoCentavos: 30 }),
      (erro) => erro instanceof ErroApiFinanceira && erro.status === 409 && erro.message.includes('Já existe'),
    )

    globalThis.fetch = async () => new Response('erro-interno-banco-secreto', { status: 503 })
    await assert.rejects(listarFechamentos(), (erro) => {
      assert.equal(erro.status, 503)
      assert.ok(!erro.message.includes('erro-interno-banco-secreto'))
      return true
    })

    globalThis.fetch = async () => new Response(JSON.stringify({ detail: 'segredo' }), {
      status: 401,
      headers: { 'content-type': 'application/json' },
    })
    await assert.rejects(listarFechamentos(), (erro) => erro.status === 401)
    assert.deepEqual(perdidas, [401])

    globalThis.fetch = async () => { throw new TypeError('falha-rede') }
    await assert.rejects(listarFechamentos(), (erro) => erro.status === 0)
  } finally {
    cancelar()
    globalThis.fetch = original
  }
})
