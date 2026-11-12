import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const financeiroUrl = await modulo(new URL('../src/utils/financeiro.ts', import.meta.url))
const storageUrl = await modulo(new URL('../src/services/despesasStorage.ts', import.meta.url), [
  ["'../utils/financeiro'", JSON.stringify(financeiroUrl)],
])
const { salvarDespesaLocal, atualizarDespesaLocal, excluirDespesaLocal, carregarDespesas } = await import(storageUrl)
const registros = new Map()
const dados = { data: '2026-11-07', descricao: 'Embalagens fictícias', valorCentavos: 1050 }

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

test('permite várias despesas na mesma data com identificadores diferentes', () => {
  const primeira = salvarDespesaLocal(dados)
  const segunda = salvarDespesaLocal({ ...dados, descricao: 'Gelo fictício' })
  assert.notEqual(primeira.id, segunda.id)
  assert.equal(carregarDespesas().length, 2)
  assert.equal(carregarDespesas()[0].valorCentavos, 1050)
})

test('edição preserva identidade e permite corrigir data sem duplicar', () => {
  const despesa = salvarDespesaLocal(dados)
  const corrigida = { ...despesa, data: '2026-11-06', descricao: '  Correção fictícia  ', valorCentavos: 2000 }
  assert.equal(atualizarDespesaLocal(corrigida), 'atualizado')
  assert.deepEqual(carregarDespesas(), [{ ...corrigida, descricao: 'Correção fictícia' }])
  assert.equal(atualizarDespesaLocal({ ...corrigida, id: 'inexistente' }), 'nao-encontrado')
})

test('rejeita data inválida, descrição vazia/longa, negativos, frações e limites inseguros', () => {
  for (const alteracao of [
    { data: '2026-02-30' }, { descricao: '   ' }, { descricao: 'x'.repeat(161) },
    { valorCentavos: -1 }, { valorCentavos: 0.5 }, { valorCentavos: NaN },
    { valorCentavos: Number.MAX_SAFE_INTEGER + 1 },
  ]) assert.throws(() => salvarDespesaLocal({ ...dados, ...alteracao }))
  assert.equal(registros.size, 0)
  assert.equal(salvarDespesaLocal({ ...dados, valorCentavos: 0 }).valorCentavos, 0)
})

test('leitura ignora JSON inválido, chave divergente e outros módulos sem apagá-los', () => {
  const despesa = salvarDespesaLocal(dados)
  registros.set('golfinho:demo:despesa:outra', JSON.stringify(despesa))
  registros.set('golfinho:demo:despesa:quebrada', '{')
  registros.set('golfinho:demo:fechamento:2026-11-07', JSON.stringify(dados))
  assert.deepEqual(carregarDespesas(), [despesa])
  assert.equal(registros.size, 4)
})

test('falha de escrita preserva despesa anterior e é propagada para a página', () => {
  const despesa = salvarDespesaLocal(dados)
  localStorage.setItem = () => { throw new Error('QuotaExceededError') }
  assert.throws(() => atualizarDespesaLocal({ ...despesa, valorCentavos: 999 }), /QuotaExceededError/)
  assert.deepEqual(carregarDespesas(), [despesa])
})


test('exclusão manual remove apenas a despesa escolhida e tolera registro ausente', () => {
  const primeira = salvarDespesaLocal(dados)
  const segunda = salvarDespesaLocal(dados)
  assert.equal(excluirDespesaLocal(primeira), 'excluido')
  assert.deepEqual(carregarDespesas(), [segunda])
  assert.equal(excluirDespesaLocal(primeira), 'nao-encontrado')
})

test('exclusão bloqueia despesas vinculadas e preserva registro em falha de armazenamento', () => {
  const despesa = salvarDespesaLocal(dados)
  assert.throws(() => excluirDespesaLocal({ ...despesa, origemContaId: 'conta-ficticia' }))
  assert.throws(() => excluirDespesaLocal({ ...despesa, id: 'conta-ficticia' }))
  localStorage.removeItem = () => { throw new Error('SecurityError') }
  assert.throws(() => excluirDespesaLocal(despesa), /SecurityError/)
  assert.deepEqual(carregarDespesas(), [despesa])
})
