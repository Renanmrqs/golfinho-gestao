import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const financeiroUrl = await modulo(new URL('../src/utils/financeiro.ts', import.meta.url))
const datasLoteUrl = await modulo(new URL('../src/utils/datasLote.ts', import.meta.url), [
  ["'./financeiro'", JSON.stringify(financeiroUrl)],
])
const exportacaoUrl = await modulo(new URL('../src/utils/exportacaoDashboard.ts', import.meta.url), [
  ["'./datasLote'", JSON.stringify(datasLoteUrl)],
  ["'./financeiro'", JSON.stringify(financeiroUrl)],
])
const {
  descreverPeriodo,
  filtrarDespesasPorBusca,
  gerarCsvPeriodo,
  gerarTextoResumoWhatsapp,
  nomeArquivoCsv,
} = await import(exportacaoUrl)

test('busca de despesas ignora acentos, maiúsculas e espaços extras', () => {
  const itens = [
    { id: '1', descricao: 'Água mineral e Gelo escama' },
    { id: '2', descricao: 'Embalagens térmicas' },
    { id: '3', descricao: 'Manutenção freezer' },
  ]
  assert.equal(filtrarDespesasPorBusca(itens, '  agua ').length, 1)
  assert.equal(filtrarDespesasPorBusca(itens, 'TERMICA').length, 1)
  assert.equal(filtrarDespesasPorBusca(itens, '').length, 3)
  assert.equal(filtrarDespesasPorBusca(itens, 'inexistente').length, 0)
})

test('resumo para WhatsApp formata valores, canais e rotula balanço simples', () => {
  const texto = gerarTextoResumoWhatsapp({
    periodo: { inicio: '2026-11-01', fim: '2026-11-28' },
    resumo: { faturamentoCentavos: 150000, despesasCentavos: 45000, diferencaCentavos: 105000 },
    meiosPagamento: { dinheiroCentavos: 30000, pixCentavos: 70000, cartaoCentavos: 50000, totalCentavos: 150000 },
    quantidadeFechamentos: 2,
    quantidadeDespesas: 3,
  })
  assert.ok(texto)
  assert.ok(texto.includes('01/11/2026 até 28/11/2026'))
  assert.ok(texto.includes('Pix:'))
  assert.ok(texto.includes('Balanço simples (Entradas − Saídas):'))

  assert.equal(
    gerarTextoResumoWhatsapp({
      periodo: { inicio: '', fim: '' },
      resumo: { faturamentoCentavos: null, despesasCentavos: 0, diferencaCentavos: null },
      meiosPagamento: null,
      quantidadeFechamentos: 0,
      quantidadeDespesas: 0,
    }),
    null,
  )
})

test('CSV inclui BOM UTF-8, separador ponto e vírgula e neutraliza fórmulas perigosas', () => {
  const csv = gerarCsvPeriodo({
    periodo: { inicio: '2026-11-28', fim: '2026-11-28' },
    resumo: { faturamentoCentavos: 6000, despesasCentavos: 1500, diferencaCentavos: 4500 },
    fechamentos: [{ data: '2026-11-28', dinheiroCentavos: 1000, pixCentavos: 2000, cartaoCentavos: 3000 }],
    despesas: [
      { data: '2026-11-28', descricao: '=CMD();Gelo "escama"', valorCentavos: 1500, origemContaId: null },
    ],
  })
  assert.ok(csv.startsWith('\uFEFF'))
  assert.ok(csv.includes('Entrada (Fechamento);28/11/2026;Fechamento diário;10,00;20,00;30,00;60,00'))
  assert.ok(csv.includes('"\'=CMD();Gelo ""escama"""'))
  assert.equal(descreverPeriodo({ inicio: '2026-11-28', fim: '2026-11-28' }), '28/11/2026')
  assert.equal(nomeArquivoCsv({ inicio: '2026-11-01', fim: '2026-11-28' }, '2026-11-28'), 'golfinho-relatorio-2026-11-01-a-2026-11-28.csv')
})
