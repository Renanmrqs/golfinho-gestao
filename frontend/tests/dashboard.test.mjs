import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const financeiroUrl = await modulo(new URL('../src/utils/financeiro.ts', import.meta.url))
const contasUrl = await modulo(new URL('../src/utils/contas.ts', import.meta.url), [
  ["'./financeiro'", JSON.stringify(financeiroUrl)],
])
const periodoUrl = await modulo(new URL('../src/utils/periodo.ts', import.meta.url), [
  ["'./financeiro'", JSON.stringify(financeiroUrl)],
])
const resumoUrl = await modulo(new URL('../src/utils/resumoDashboard.ts', import.meta.url), [
  ["'./contas'", JSON.stringify(contasUrl)],
  ["'./financeiro'", JSON.stringify(financeiroUrl)],
])
const evolucaoUrl = await modulo(new URL('../src/utils/evolucaoDashboard.ts', import.meta.url), [
  ["'./financeiro'", JSON.stringify(financeiroUrl)],
  ["'./periodo'", JSON.stringify(periodoUrl)],
  ["'./resumoDashboard'", JSON.stringify(resumoUrl)],
])
const { filtrarPeriodo, periodoAnteriorEquivalente, periodoValido, periodoRapido } = await import(periodoUrl)
const { resumirAlertaContas, resumirDashboard, resumirMeiosPagamento } = await import(resumoUrl)
const { compararDashboardPeriodoAnterior, construirEvolucaoDashboard } = await import(evolucaoUrl)
const fechamentos = [
  { data: '2026-11-06', dinheiroCentavos: 1000, pixCentavos: 2000, cartaoCentavos: 3000 },
  { data: '2026-11-07', dinheiroCentavos: 100, pixCentavos: 200, cartaoCentavos: 300 },
]
const despesas = [
  { id: 'exemplo-1', data: '2026-11-06', descricao: 'Fictícia A', valorCentavos: 500 },
  { id: 'exemplo-2', data: '2026-11-07', descricao: 'Fictícia B', valorCentavos: 1000 },
]

test('atalhos de hoje, ontem e mês atual usam limites inclusivos até a data informada', () => {
  assert.deepEqual(periodoRapido('hoje', '2026-11-16'), { inicio: '2026-11-16', fim: '2026-11-16' })
  assert.deepEqual(periodoRapido('ontem', '2026-11-16'), { inicio: '2026-11-15', fim: '2026-11-15' })
  const periodo = periodoRapido('mes-atual', '2026-11-06')
  assert.deepEqual(periodo, { inicio: '2026-11-01', fim: '2026-11-06' })
  assert.equal(filtrarPeriodo(fechamentos, periodo).length, 1)
  assert.equal(filtrarPeriodo(despesas, periodo).length, 1)
})

test('mês anterior respeita virada de ano e fevereiro bissexto', () => {
  for (const [hoje, inicio, fim] of [
    ['2026-01-16', '2025-12-01', '2025-12-31'],
    ['2024-03-01', '2024-02-01', '2024-02-29'],
    ['2026-03-31', '2026-02-01', '2026-02-28'],
  ]) assert.deepEqual(periodoRapido('mes-anterior', hoje), { inicio, fim })
})

test('atalho rejeita data inexistente', () => {
  assert.throws(() => periodoRapido('mes-anterior', '2026-02-30'), /data válida/)
})

test('mesmo período inclusivo para faturamento e despesas, com diferença negativa', () => {
  const periodo = { inicio: '2026-11-07', fim: '2026-11-07' }
  assert.deepEqual(resumirDashboard(filtrarPeriodo(fechamentos, periodo), filtrarPeriodo(despesas, periodo)), {
    faturamentoCentavos: 600, despesasCentavos: 1000, diferencaCentavos: -400,
  })
})

test('soma meios de pagamento separadamente e bloqueia overflow', () => {
  assert.deepEqual(resumirMeiosPagamento(fechamentos), {
    dinheiroCentavos: 1100,
    pixCentavos: 2200,
    cartaoCentavos: 3300,
    totalCentavos: 6600,
  })
  const comCaderno = [
    ...fechamentos,
    { data: '2026-11-08', dinheiroCentavos: 9000, pixCentavos: 0, cartaoCentavos: 0, apenasTotal: true },
  ]
  assert.equal(resumirDashboard(comCaderno, []).faturamentoCentavos, 15600)
  assert.equal(resumirMeiosPagamento(comCaderno).totalCentavos, 6600)
  assert.equal(resumirMeiosPagamento(null), null)
  assert.equal(
    resumirMeiosPagamento([{ ...fechamentos[0], pixCentavos: Number.MAX_SAFE_INTEGER }]),
    null,
  )
})

test('resume alertas de contas vencidas e vencendo hoje ignorando pagas', () => {
  const contas = [
    { vencimento: '2026-11-19', valorCentavos: 3000, pagamento: null },
    { vencimento: '2026-11-20', valorCentavos: 4500, pagamento: null },
    { vencimento: '2026-11-18', valorCentavos: 9000, pagamento: { data: '2026-11-18' } },
  ]
  assert.deepEqual(resumirAlertaContas(contas, '2026-11-20'), {
    vencidasQuantidade: 1,
    vencidasCentavos: 3000,
    vencemHojeQuantidade: 1,
    vencemHojeCentavos: 4500,
  })
  assert.equal(resumirAlertaContas(null, '2026-11-20'), null)
})

test('sem datas inclui tudo; limites abertos e período vazio são respeitados', () => {
  assert.equal(filtrarPeriodo(fechamentos, { inicio: '', fim: '' }).length, 2)
  assert.equal(filtrarPeriodo(fechamentos, { inicio: '2026-11-07', fim: '' }).length, 1)
  assert.equal(filtrarPeriodo(fechamentos, { inicio: '', fim: '2026-11-06' }).length, 1)
  const vazio = filtrarPeriodo(fechamentos, { inicio: '2026-12-01', fim: '' })
  assert.deepEqual(resumirDashboard(vazio, []), {
    faturamentoCentavos: 0, despesasCentavos: 0, diferencaCentavos: 0,
  })
})

test('datas inválidas e período invertido não incluem lançamentos', () => {
  for (const periodo of [
    { inicio: '2026-11-08', fim: '2026-11-07' },
    { inicio: '2026-02-30', fim: '' },
    { inicio: '', fim: '07/11/2026' },
  ]) {
    assert.equal(periodoValido(periodo), false)
    assert.deepEqual(filtrarPeriodo(fechamentos, periodo), [])
  }
})

test('falha em uma fonte não vira zero nem esconde o total da outra', () => {
  assert.deepEqual(resumirDashboard(fechamentos, null), {
    faturamentoCentavos: 6600, despesasCentavos: null, diferencaCentavos: null,
  })
  assert.deepEqual(resumirDashboard(null, despesas), {
    faturamentoCentavos: null, despesasCentavos: 1500, diferencaCentavos: null,
  })
})

test('somas inseguras bloqueiam o resultado derivado', () => {
  assert.equal(resumirDashboard([
    { ...fechamentos[0], dinheiroCentavos: Number.MAX_SAFE_INTEGER },
  ], despesas).diferencaCentavos, null)
  assert.deepEqual(resumirDashboard(fechamentos, [
    { ...despesas[0], valorCentavos: Number.MAX_SAFE_INTEGER }, despesas[1],
  ]), { faturamentoCentavos: 6600, despesasCentavos: null, diferencaCentavos: null })
})

test('atalho de últimos 7 dias e cálculo do período anterior equivalente respeitam calendário', () => {
  assert.deepEqual(periodoRapido('ultimos-7-dias', '2026-11-28'), {
    inicio: '2026-11-22',
    fim: '2026-11-28',
  })

  // 1 dia -> ontem
  assert.deepEqual(periodoAnteriorEquivalente({ inicio: '2026-11-28', fim: '2026-11-28' }), {
    periodo: { inicio: '2026-11-27', fim: '2026-11-27' },
    rotulo: 'vs. dia anterior (27/11)',
  })

  // 7 dias -> 7 dias imediatamente anteriores
  assert.deepEqual(periodoAnteriorEquivalente({ inicio: '2026-11-22', fim: '2026-11-28' }), {
    periodo: { inicio: '2026-11-15', fim: '2026-11-21' },
    rotulo: 'vs. 15/11 a 21/11',
  })

  // Mês até hoje (com ajuste de fim de mês curto em fevereiro)
  assert.deepEqual(periodoAnteriorEquivalente({ inicio: '2026-03-01', fim: '2026-03-30' }), {
    periodo: { inicio: '2026-02-01', fim: '2026-02-28' },
    rotulo: 'vs. 01/02 a 28/02',
  })

  // Mês fechado -> mês fechado anterior inclusive na virada de ano
  assert.deepEqual(periodoAnteriorEquivalente({ inicio: '2026-01-01', fim: '2026-01-31' }), {
    periodo: { inicio: '2025-12-01', fim: '2025-12-31' },
    rotulo: 'vs. dez/2025',
  })

  // Sem limites fechados -> sem comparativo artificial
  assert.equal(periodoAnteriorEquivalente({ inicio: '', fim: '' }), null)
  assert.equal(periodoAnteriorEquivalente({ inicio: '2026-11-01', fim: '' }), null)
})

test('comparativo com período anterior calcula variação percentual e base zerada sem divisão inválida', () => {
  const periodoAtual = { inicio: '2026-11-07', fim: '2026-11-07' }
  const resumoAtual = resumirDashboard(
    filtrarPeriodo(fechamentos, periodoAtual),
    filtrarPeriodo(despesas, periodoAtual),
  )
  const comp = compararDashboardPeriodoAnterior(fechamentos, despesas, periodoAtual, resumoAtual)
  assert.ok(comp)
  assert.equal(comp.rotulo, 'vs. dia anterior (06/11)')
  assert.equal(comp.faturamento.anteriorCentavos, 6000)
  assert.equal(comp.faturamento.diferencaCentavos, -5400)
  assert.equal(comp.faturamento.percentual, -90)
  assert.equal(comp.despesas.anteriorCentavos, 500)
  assert.equal(comp.despesas.diferencaCentavos, 500)
  assert.equal(comp.despesas.percentual, 100)
  assert.deepEqual(comp.diferenca, { anteriorCentavos: 5500, diferencaCentavos: -5900 })

  const semBase = compararDashboardPeriodoAnterior(
    fechamentos,
    despesas,
    { inicio: '2026-11-06', fim: '2026-11-06' },
    { faturamentoCentavos: 6000, despesasCentavos: 500, diferencaCentavos: 5500 },
  )
  assert.equal(semBase.faturamento.anteriorCentavos, 0)
  assert.equal(semBase.faturamento.percentual, null)
})

test('série de evolução exibe apenas dias/meses com fechamento e calcula média', () => {
  const diario = construirEvolucaoDashboard(
    fechamentos,
    despesas,
    { inicio: '2026-11-05', fim: '2026-11-07' },
  )
  assert.equal(diario.modo, 'diario')
  assert.deepEqual(diario.pontos.map((p) => p.chave), ['2026-11-06', '2026-11-07'])
  assert.equal(diario.pontos[0].faturamentoCentavos, 6000)
  assert.equal(diario.pontos[1].faturamentoCentavos, 600)
  assert.equal(diario.mediaCentavos, 3300)
  assert.equal(diario.picoFaturamento.chave, '2026-11-06')

  const mensal = construirEvolucaoDashboard(
    [
      { data: '2026-09-10', dinheiroCentavos: 2000, pixCentavos: 0, cartaoCentavos: 0 },
      { data: '2026-11-06', dinheiroCentavos: 1000, pixCentavos: 2000, cartaoCentavos: 3000 },
    ],
    despesas,
    { inicio: '', fim: '' },
  )
  assert.equal(mensal.modo, 'mensal')
  assert.deepEqual(mensal.pontos.map((p) => p.chave), ['2026-09', '2026-11'])
  assert.equal(mensal.mediaCentavos, 4000)

  const unicoDia = construirEvolucaoDashboard(
    [fechamentos[1]],
    [despesas[1]],
    { inicio: '2026-11-07', fim: '2026-11-07' },
  )
  assert.equal(unicoDia.modo, 'unico-dia')
  assert.equal(unicoDia.pontos.length, 1)

  const vazio = construirEvolucaoDashboard([], despesas, { inicio: '', fim: '' })
  assert.equal(vazio.modo, 'vazio')
})
