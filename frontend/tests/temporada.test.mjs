import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const financeiroUrl = await modulo(new URL('../src/utils/financeiro.ts', import.meta.url))
const temporadaUrl = await modulo(new URL('../src/utils/temporada.ts', import.meta.url), [
  ["'./financeiro'", JSON.stringify(financeiroUrl)],
])

const { anoBaseTemporada, resumirRecorteTemporada } = await import(temporadaUrl)

function fech(data, total, observacao) {
  return {
    id: `id-${data}`,
    data,
    dinheiroCentavos: total,
    pixCentavos: 0,
    cartaoCentavos: 0,
    apenasTotal: true,
    versao: 1,
    ...(observacao ? { observacao } : {}),
  }
}

test('identifica ano base da temporada corretamente em dezembro e janeiro', () => {
  assert.equal(anoBaseTemporada('2026-12-05'), 2026)
  assert.equal(anoBaseTemporada('2027-01-15'), 2026)
  assert.equal(anoBaseTemporada('2027-03-20'), 2026)
})

test('compara dezembro em andamento de forma justa até hoje sem distorcer a meta fechada', () => {
  const lista = [
    // Dez/2025: 01..05 somam 100000; 20..21 somam mais 200000 (meta fechada = 300000)
    fech('2025-12-01', 20000),
    fech('2025-12-02', 20000),
    fech('2025-12-03', 20000),
    fech('2025-12-04', 20000),
    fech('2025-12-05', 20000),
    fech('2025-12-20', 100000),
    fech('2025-12-21', 100000),
    // Dez/2026 até 05/12: 3 dias somando 120000 (+20% vs 100000 da mesma altura)
    fech('2026-12-02', 30000, 'Chuva forte'),
    fech('2026-12-04', 40000),
    fech('2026-12-05', 50000, 'Sol / movimento'),
  ]

  const resumo = resumirRecorteTemporada(lista, 'dez', '2026-12-05')
  assert.equal(resumo.emAndamento, true)
  assert.equal(resumo.totalAtualCentavos, 120000)
  assert.equal(resumo.totalAnteriorJustoCentavos, 100000)
  assert.equal(resumo.variacaoJustaPct, 20)
  assert.equal(resumo.metaAnteriorFechadoCentavos, 300000)
  assert.equal(resumo.progressoMetaPct, 40)
  assert.equal(resumo.mediaDiariaAtualCentavos, 40000)
  assert.equal(resumo.projecaoCentavos, 40000 * 7)
  assert.equal(resumo.notasPeriodoAtual.length, 2)
  assert.ok(resumo.insightsAutomaticos.some((t) => /chuva/i.test(t)))
})

test('oculta projeção quando há menos de 3 dias abertos no período atual', () => {
  const lista = [
    fech('2025-12-01', 20000),
    fech('2026-12-01', 25000),
    fech('2026-12-02', 30000),
  ]
  const resumo = resumirRecorteTemporada(lista, 'dez', '2026-12-02')
  assert.equal(resumo.projecaoCentavos, null)
  assert.equal(resumo.diasAtual, 2)
})

test('quando hoje ainda não foi fechado, compara até a última data fechada contra a mesma data do ano anterior', () => {
  const lista = [
    fech('2025-12-01', 20000),
    fech('2025-12-02', 20000),
    fech('2025-12-03', 20000),
    fech('2025-12-04', 20000),
    fech('2025-12-05', 50000), // não deve entrar na base justa antes de fechar 05/12/2026
    fech('2026-12-01', 25000),
    fech('2026-12-02', 25000),
    fech('2026-12-03', 25000),
    fech('2026-12-04', 25000),
  ]
  const resumo = resumirRecorteTemporada(lista, 'dez', '2026-12-05')
  assert.equal(resumo.totalAtualCentavos, 100000)
  assert.equal(resumo.totalAnteriorJustoCentavos, 80000)
  assert.equal(resumo.variacaoJustaPct, 25)
  assert.match(resumo.subtitulo, /01\/12 a 04\/12/)
  assert.match(resumo.subtitulo, /hoje ainda em aberto/)
})
