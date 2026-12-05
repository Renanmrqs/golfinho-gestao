import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const rotas = await import(await modulo(new URL('../src/utils/rotas.ts', import.meta.url)))

test('mapeia caminhos conhecidos para páginas e usa dashboard como padrão seguro', () => {
  assert.equal(rotas.paginaDaUrl('/'), 'dashboard')
  assert.equal(rotas.paginaDaUrl('/temporada'), 'temporada')
  assert.equal(rotas.paginaDaUrl('/temporada/'), 'temporada')
  assert.equal(rotas.paginaDaUrl('/fechamentos'), 'fechamentos')
  assert.equal(rotas.paginaDaUrl('/fechamentos/'), 'fechamentos')
  assert.equal(rotas.paginaDaUrl('/DESPESAS'), 'despesas')
  assert.equal(rotas.paginaDaUrl('/contas/'), 'contas')
  assert.equal(rotas.paginaDaUrl('/historico'), 'historico')
  assert.equal(rotas.paginaDaUrl('/rota-inexistente'), 'dashboard')
})

test('gera caminhos limpos e títulos legíveis por página', () => {
  assert.equal(rotas.caminhoDaPagina('dashboard'), '/')
  assert.equal(rotas.caminhoDaPagina('temporada'), '/temporada')
  assert.equal(rotas.caminhoDaPagina('fechamentos'), '/fechamentos')
  assert.equal(rotas.caminhoDaPagina('despesas'), '/despesas')
  assert.equal(rotas.caminhoDaPagina('contas'), '/contas')
  assert.ok(rotas.tituloDaPagina('temporada').includes('Temporada'))
  assert.ok(rotas.tituloDaPagina('contas').includes('Contas a pagar'))
})

test('vercel.json cobre o rewrite de todas as rotas da SPA para evitar 404 ao recarregar', () => {
  const vercel = JSON.parse(
    readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'),
  )
  const regraSpa = vercel.rewrites.find((r) => r.destination === '/index.html')
  assert.ok(regraSpa, 'Regra SPA ausente em vercel.json')
  for (const rota of ['temporada', 'fechamentos', 'despesas', 'contas', 'historico']) {
    assert.ok(
      regraSpa.source.includes(rota),
      `Rota "/${rota}" precisa constar no rewrite SPA de vercel.json`,
    )
  }
})
