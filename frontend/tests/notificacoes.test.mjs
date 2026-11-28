import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const apiFinanceiraUrl = await modulo(new URL('../src/services/apiFinanceira.ts', import.meta.url))
const notifUrl = await modulo(new URL('../src/services/notificacoesApi.ts', import.meta.url), [
  ["'./apiFinanceira'", JSON.stringify(apiFinanceiraUrl)],
])

const { buscarChavePublicaPush, dispararTestePush, salvarInscricaoPush, urlBase64ParaUint8Array } = await import(notifUrl)

test('converte base64url VAPID para Uint8Array e comunica rotas de notificação', async () => {
  const bytes = urlBase64ParaUint8Array('AQID-f8')
  assert.deepEqual(Array.from(bytes), [1, 2, 3, 249, 255])

  const original = globalThis.fetch
  const chamadas = []
  try {
    globalThis.fetch = async (url, opcoes) => {
      chamadas.push({ url, metodo: opcoes.method })
      if (url.endsWith('/chave-publica')) {
        return new Response(JSON.stringify({ chave_publica: 'B' + 'x'.repeat(86) }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (url.endsWith('/inscricoes')) {
        return new Response(JSON.stringify({ ok: true }), {
          status: 201,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response(JSON.stringify({ enviados: 1 }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }

    const chave = await buscarChavePublicaPush()
    assert.equal(chave.length, 87)
    await salvarInscricaoPush({
      endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
      keys: { p256dh: 'p'.repeat(87), auth: 'a'.repeat(22) },
    })
    assert.equal(await dispararTestePush('https://fcm.googleapis.com/fcm/send/abc'), 1)
    assert.equal(chamadas.length, 3)
  } finally {
    globalThis.fetch = original
  }
})
