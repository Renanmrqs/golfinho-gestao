import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const financeiroUrl = await modulo(new URL('../src/utils/financeiro.ts', import.meta.url))
const datasLoteUrl = await modulo(new URL('../src/utils/datasLote.ts', import.meta.url), [
  ["'./financeiro'", JSON.stringify(financeiroUrl)],
])
const apiFinanceiraUrl = await modulo(new URL('../src/services/apiFinanceira.ts', import.meta.url))
const historicoUtilsUrl = await modulo(new URL('../src/utils/historico.ts', import.meta.url), [
  ["'./datasLote'", JSON.stringify(datasLoteUrl)],
  ["'./financeiro'", JSON.stringify(financeiroUrl)],
])
const historicoApiUrl = await modulo(new URL('../src/services/historicoApi.ts', import.meta.url), [
  ["'./apiFinanceira'", JSON.stringify(apiFinanceiraUrl)],
])

const { resumirEventoHistorico, textoAutoria } = await import(historicoUtilsUrl)
const { converterItemHistoricoApi, listarHistorico } = await import(historicoApiUrl)

test('texto de autoria identifica criador e eventual edição por outra pessoa', () => {
  const perfis = { p1: 'Elian', p2: 'Renan' }
  assert.equal(textoAutoria('p1', 'p1', perfis), 'Por Elian')
  assert.equal(textoAutoria('p1', 'p2', perfis), 'Por Elian · editado por Renan')
  assert.equal(textoAutoria(undefined, undefined, perfis), null)
})

test('resumo de eventos descreve antes e depois de fechamentos, despesas e contas', () => {
  const edicaoDespesa = resumirEventoHistorico({
    id: '1',
    modulo: 'despesas',
    registroId: 'r1',
    acao: 'editar',
    perfilId: 'p1',
    perfilNome: 'Elian',
    ocorridoEm: '2026-11-28T18:00:00Z',
    antes: { data: '2026-11-28', descricao: 'Gelo', valor_centavos: 10000 },
    depois: { data: '2026-11-28', descricao: 'Gelo escama', valor_centavos: 12000 },
  })
  assert.equal(edicaoDespesa.etiquetaAcao, 'Editado')
  assert.ok(edicaoDespesa.detalhe.includes('→'))

  const exclusaoFechamento = resumirEventoHistorico({
    id: '2',
    modulo: 'fechamentos',
    registroId: 'r2',
    acao: 'excluir',
    perfilId: 'p1',
    perfilNome: 'Elian',
    ocorridoEm: '2026-11-28T19:00:00Z',
    antes: { data: '2026-11-27', total_centavos: 250000 },
    depois: { data: '2026-11-27', total_centavos: 250000 },
  })
  assert.equal(exclusaoFechamento.etiquetaAcao, 'Excluído')
  assert.ok(exclusaoFechamento.titulo.includes('27/11/2026'))

  const conversaoSoTotalParaDetalhado = resumirEventoHistorico({
    id: '3',
    modulo: 'fechamentos',
    registroId: 'r3',
    acao: 'editar',
    perfilId: 'p1',
    perfilNome: 'Elian',
    ocorridoEm: '2026-11-29T19:00:00Z',
    antes: { data: '2026-11-29', total_centavos: 120000, apenas_total: true },
    depois: { data: '2026-11-29', total_centavos: 120000, apenas_total: false },
  })
  assert.ok(conversaoSoTotalParaDetalhado.detalhe.includes('detalhado em Dinheiro/Pix/Cartão'))
})

test('cliente HTTP de histórico valida resposta e filtra por módulo', async () => {
  const original = globalThis.fetch
  try {
    globalThis.fetch = async (url) => {
      assert.equal(url, '/api/v1/historico?modulo=despesas&limite=30')
      return new Response(
        JSON.stringify([
          {
            id: 'e1',
            modulo: 'despesas',
            registro_id: 'd1',
            acao: 'criar',
            perfil_id: 'p1',
            perfil_nome: 'Elian',
            ocorrido_em: '2026-11-28T18:00:00Z',
            antes: null,
            depois: { data: '2026-11-28', descricao: 'Gelo', valor_centavos: 5000 },
          },
        ]),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    }
    const lista = await listarHistorico('despesas', 30)
    assert.equal(lista.length, 1)
    assert.equal(lista[0].perfilNome, 'Elian')
    assert.throws(() => converterItemHistoricoApi({ id: 'x', modulo: 'invalido' }))
  } finally {
    globalThis.fetch = original
  }
})
