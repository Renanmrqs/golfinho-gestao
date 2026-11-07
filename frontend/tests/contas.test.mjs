import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const contas = await import(await modulo(new URL('../src/services/contasStorage.ts', import.meta.url)))
const { carregarDespesas, atualizarDespesaLocal } = await import(
  await modulo(new URL('../src/services/despesasStorage.ts', import.meta.url))
)
const { situacaoConta } = await import(await modulo(new URL('../src/utils/contas.ts', import.meta.url)))
const { resumirDashboard } = await import(await modulo(new URL('../src/utils/resumoDashboard.ts', import.meta.url)))
const registros = new Map()
const dados = { descricao: 'Energia fictícia', vencimento: '2026-01-01', valorCentavos: 10000 }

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

function cadastrar() {
  contas.salvarContaLocal(dados)
  return contas.carregarContas()[0]
}

test('cadastro e edição preservam identidade e permitem várias contas no mesmo vencimento', () => {
  const conta = cadastrar()
  contas.salvarContaLocal(dados)
  contas.atualizarContaLocal(conta.id, { ...dados, valorCentavos: 2000 })
  assert.equal(contas.carregarContas().length, 2)
  assert.equal(contas.carregarContas().find((item) => item.id === conta.id).valorCentavos, 2000)
  assert.equal(carregarDespesas().length, 0)
})

test('vencimento hoje é pendente; antes de hoje é vencida e pagamento prevalece', () => {
  const conta = cadastrar()
  assert.equal(situacaoConta(conta, '2026-01-01'), 'pendente')
  assert.equal(situacaoConta(conta, '2026-01-02'), 'vencida')
  assert.equal(situacaoConta({ ...conta, pagamento: { data: '2026-01-01' } }, '2026-01-02'), 'paga')
})

test('pagamento cria uma única despesa derivada na data paga e atualiza Dashboard', () => {
  const conta = cadastrar()
  contas.pagarContaLocal(conta.id, '2026-01-02')
  const despesas = carregarDespesas()
  assert.equal(despesas.length, 1)
  assert.equal(despesas[0].origemContaId, conta.id)
  assert.equal(despesas[0].data, '2026-01-02')
  assert.equal(registros.size, 1) // Nenhuma segunda escrita para uma cópia da despesa.
  assert.equal(resumirDashboard([], despesas).diferencaCentavos, -10000)
  assert.throws(() => contas.pagarContaLocal(conta.id, '2026-01-03'), /já está paga/)
  assert.equal(carregarDespesas().length, 1)
})

test('desfazer retira despesa vinculada e permite pagar novamente sem duplicar', () => {
  const conta = cadastrar()
  contas.pagarContaLocal(conta.id, '2026-01-02')
  contas.desfazerPagamentoLocal(conta.id)
  assert.equal(carregarDespesas().length, 0)
  assert.equal(contas.carregarContas()[0].pagamento, null)
  assert.throws(() => contas.desfazerPagamentoLocal(conta.id), /já está pendente/)
  contas.pagarContaLocal(conta.id, '2026-01-03')
  assert.equal(carregarDespesas().length, 1)
})

test('bloqueia editar/excluir conta paga e editar despesa vinculada diretamente', () => {
  const conta = cadastrar()
  contas.pagarContaLocal(conta.id, '2026-01-02')
  assert.throws(() => contas.atualizarContaLocal(conta.id, dados), /Desfaça/)
  assert.throws(() => contas.excluirContaLocal(conta.id), /Desfaça/)
  assert.throws(() => atualizarDespesaLocal(carregarDespesas()[0]), /Contas a pagar/)
  contas.desfazerPagamentoLocal(conta.id)
  contas.excluirContaLocal(conta.id)
  assert.equal(contas.carregarContas().length, 0)
})

test('valida descrição, vencimento, valores e data de pagamento sem alterar registro', () => {
  for (const alteracao of [{ descricao: ' ' }, { descricao: 'x'.repeat(161) },
    { vencimento: '2026-02-30' }, { valorCentavos: -1 }, { valorCentavos: 0.5 },
    { valorCentavos: Number.MAX_SAFE_INTEGER + 1 }]) {
    assert.throws(() => contas.salvarContaLocal({ ...dados, ...alteracao }))
  }
  const conta = cadastrar()
  assert.throws(() => contas.pagarContaLocal(conta.id, '9999-12-31'), /data de pagamento/)
  assert.throws(() => contas.pagarContaLocal(conta.id, '2026-02-30'), /data de pagamento/)
  assert.equal(contas.carregarContas()[0].pagamento, null)
})

test('falha de escrita ao pagar ou desfazer preserva conta e total anterior', () => {
  const conta = cadastrar()
  const original = localStorage.setItem
  localStorage.setItem = () => { throw new Error('QuotaExceededError') }
  assert.throws(() => contas.pagarContaLocal(conta.id, '2026-01-02'))
  assert.equal(carregarDespesas().length, 0)
  localStorage.setItem = original
  contas.pagarContaLocal(conta.id, '2026-01-02')
  localStorage.setItem = () => { throw new Error('QuotaExceededError') }
  assert.throws(() => contas.desfazerPagamentoLocal(conta.id))
  assert.equal(carregarDespesas().length, 1)
})

test('leitura ignora registros inválidos ou chaves divergentes sem apagar', () => {
  const conta = cadastrar()
  registros.set('golfinho:demo:conta:quebrada', '{')
  registros.set('golfinho:demo:conta:outra', JSON.stringify(conta))
  assert.equal(contas.carregarContas().length, 1)
  assert.equal(registros.size, 3)
  assert.throws(() => contas.excluirContaLocal('inexistente'), /não encontrada/)
})
