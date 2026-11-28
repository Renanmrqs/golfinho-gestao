import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const rotas = await import(await modulo(new URL('../src/utils/rotas.ts', import.meta.url)))

test('mapeia caminhos conhecidos para páginas e usa dashboard como padrão seguro', () => {
  assert.equal(rotas.paginaDaUrl('/'), 'dashboard')
  assert.equal(rotas.paginaDaUrl('/fechamentos'), 'fechamentos')
  assert.equal(rotas.paginaDaUrl('/fechamentos/'), 'fechamentos')
  assert.equal(rotas.paginaDaUrl('/DESPESAS'), 'despesas')
  assert.equal(rotas.paginaDaUrl('/contas/'), 'contas')
  assert.equal(rotas.paginaDaUrl('/historico'), 'historico')
  assert.equal(rotas.paginaDaUrl('/rota-inexistente'), 'dashboard')
})

test('gera caminhos limpos e títulos legíveis por página', () => {
  assert.equal(rotas.caminhoDaPagina('dashboard'), '/')
  assert.equal(rotas.caminhoDaPagina('fechamentos'), '/fechamentos')
  assert.equal(rotas.caminhoDaPagina('despesas'), '/despesas')
  assert.equal(rotas.caminhoDaPagina('contas'), '/contas')
  assert.ok(rotas.tituloDaPagina('contas').includes('Contas a pagar'))
})
