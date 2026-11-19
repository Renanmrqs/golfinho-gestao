import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const api = await import(await modulo(new URL('../src/services/acessoApi.ts', import.meta.url)))

test('entrada envia cookie e cabeçalho de proteção sem persistir senha no navegador', async () => {
  const original = globalThis.fetch
  try {
    globalThis.fetch = async (url, opcoes) => {
      assert.equal(url, '/api/v1/acesso/entrar')
      assert.equal(opcoes.credentials, 'include')
      assert.equal(opcoes.headers['X-Golfinho-Request'], '1')
      assert.equal(opcoes.cache, 'no-store')
      assert.deepEqual(JSON.parse(opcoes.body), { senha: 'somente-teste-ficticio' })
      return new Response(JSON.stringify({ expira_em: '2026-12-19T12:00:00Z', perfil: null }))
    }
    assert.equal((await api.entrar('somente-teste-ficticio')).perfil, null)
  } finally { globalThis.fetch = original }
})

test('erro de sessão e limite de tentativas preservam status sem exibir resposta interna', async () => {
  const original = globalThis.fetch
  try {
    for (const status of [401, 429, 503]) {
      globalThis.fetch = async () => new Response('detalhe-interno-ficticio', { status })
      await assert.rejects(api.consultarSessao(), (erro) => {
        assert.equal(erro.status, status)
        assert.ok(!erro.message.includes('detalhe-interno-ficticio'))
        return true
      })
    }
    globalThis.fetch = async () => new Response(null, { status: 204 })
    assert.equal(await api.sair(), undefined)
    globalThis.fetch = async () => { throw new TypeError('detalhe-rede-ficticio') }
    await assert.rejects(api.consultarSessao(), (erro) => erro.status === 0)
  } finally { globalThis.fetch = original }
})
