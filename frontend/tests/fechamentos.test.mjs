import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const financeiroUrl = await modulo(new URL('../src/utils/financeiro.ts', import.meta.url))
const { dataValida, paraCentavos, somarCentavos } = await import(financeiroUrl)
const storageUrl = await modulo(new URL('../src/services/fechamentosStorage.ts', import.meta.url), [
  ["'../utils/financeiro'", JSON.stringify(financeiroUrl)],
])
const {
  salvarFechamentoLocal, carregarFechamentos, atualizarFechamentoLocal, excluirFechamentoLocal,
} = await import(storageUrl)
const registros = new Map()
beforeEach(() => {
  registros.clear()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    get length() { return registros.size },
    key: (indice) => [...registros.keys()][indice] ?? null,
    getItem: (chave) => registros.get(chave) ?? null,
    setItem: (chave, valor) => registros.set(chave, valor),
    removeItem: (chave) => registros.delete(chave),
  } })
})
const fechamento = { data: '2026-11-07', dinheiroCentavos: 10, pixCentavos: 20, cartaoCentavos: 30 }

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
test('cadastro, duplicação preservando original e edição sem duplicar', () => {
  assert.equal(salvarFechamentoLocal(fechamento), 'salvo')
  assert.equal(salvarFechamentoLocal({ ...fechamento, pixCentavos: 999 }), 'duplicado')
  assert.deepEqual(carregarFechamentos(), [fechamento])
  assert.equal(atualizarFechamentoLocal({ ...fechamento, pixCentavos: 50 }), 'atualizado')
  assert.equal(carregarFechamentos().length, 1)
  assert.equal(carregarFechamentos()[0].pixCentavos, 50)
  assert.equal(atualizarFechamentoLocal({ ...fechamento, data: '2026-11-06' }), 'nao-encontrado')
})
test('ignora JSON inválido, chave divergente e soma insegura sem apagar dados', () => {
  registros.set('golfinho:demo:fechamento:2026-11-06', JSON.stringify(fechamento))
  registros.set('golfinho:demo:fechamento:2026-11-05', '{')
  assert.deepEqual(carregarFechamentos(), [])
  assert.equal(registros.size, 2)
  assert.throws(() => salvarFechamentoLocal({ ...fechamento, dinheiroCentavos: Number.MAX_SAFE_INTEGER }))
  assert.throws(() => salvarFechamentoLocal({ ...fechamento, data: '2026-02-30' }))
})
test('falha de armazenamento é propagada para a interface tratar', () => {
  localStorage.setItem = () => { throw new Error('QuotaExceededError') }
  assert.throws(() => salvarFechamentoLocal(fechamento), /QuotaExceededError/)
})

test('exclusão remove apenas a data escolhida e permite novo cadastro nela', () => {
  salvarFechamentoLocal(fechamento)
  const outro = { ...fechamento, data: '2026-11-06' }
  salvarFechamentoLocal(outro)
  registros.set('outra-chave', 'preservar')
  assert.equal(excluirFechamentoLocal(fechamento.data), 'excluido')
  assert.deepEqual(carregarFechamentos(), [outro])
  assert.equal(registros.get('outra-chave'), 'preservar')
  assert.equal(salvarFechamentoLocal(fechamento), 'salvo')
})

test('exclusão de data inexistente e inválida preserva os demais registros', () => {
  salvarFechamentoLocal(fechamento)
  assert.equal(excluirFechamentoLocal('2026-11-06'), 'nao-encontrado')
  assert.throws(() => excluirFechamentoLocal('2026-02-30'), /Data inválida/)
  assert.deepEqual(carregarFechamentos(), [fechamento])
})

test('falha na exclusão mantém o registro e propaga erro para a confirmação', () => {
  salvarFechamentoLocal(fechamento)
  localStorage.removeItem = () => { throw new Error('SecurityError') }
  assert.throws(() => excluirFechamentoLocal(fechamento.data), /SecurityError/)
  assert.deepEqual(carregarFechamentos(), [fechamento])
})
