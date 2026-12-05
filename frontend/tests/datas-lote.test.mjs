import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const financeiroUrl = await modulo(new URL('../src/utils/financeiro.ts', import.meta.url))
const datasLoteUrl = await modulo(new URL('../src/utils/datasLote.ts', import.meta.url), [
  ["'./financeiro'", JSON.stringify(financeiroUrl)],
])

const {
  anoMesValido,
  aplicarAnoEmData,
  aplicarMesAnoEmData,
  formatarMesCurto,
  formatarMesExtenso,
} = await import(datasLoteUrl)

test('troca o ano em lote preservando mês/dia e ajustando ano bissexto', () => {
  assert.equal(aplicarAnoEmData('2026-12-15', 2025), '2025-12-15')
  assert.equal(aplicarAnoEmData('2024-02-29', 2025), '2025-02-28')
  assert.equal(aplicarAnoEmData('data-ruim', 2025), 'data-ruim')
  assert.equal(aplicarAnoEmData('2026-12-15', 1999), '2026-12-15')
})

test('troca mês/ano em lote preservando o dia e limitando ao fim do mês destino', () => {
  assert.equal(aplicarMesAnoEmData('2026-12-20', '2025-12'), '2025-12-20')
  assert.equal(aplicarMesAnoEmData('2026-01-31', '2025-02'), '2025-02-28')
  assert.equal(aplicarMesAnoEmData('2026-01-31', '2024-02'), '2024-02-29')
  assert.equal(aplicarMesAnoEmData('2026-01-31', '2025-13'), '2026-01-31')
})

test('formata mês curto e por extenso e valida AAAA-MM', () => {
  assert.equal(anoMesValido('2025-12'), true)
  assert.equal(anoMesValido('2025-00'), false)
  assert.equal(anoMesValido('2025-13'), false)
  assert.equal(formatarMesCurto('2025-12-01'), 'Dez/2025')
  assert.equal(formatarMesCurto('2025-01'), 'Jan/2025')
  assert.equal(formatarMesExtenso('2025-12-01'), 'Dezembro 2025')
})
