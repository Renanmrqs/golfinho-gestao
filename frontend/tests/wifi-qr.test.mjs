import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const apiFinanceiraUrl = await modulo(
  new URL('../src/services/apiFinanceira.ts', import.meta.url),
)
const wifiApiUrl = await modulo(
  new URL('../src/services/wifiApi.ts', import.meta.url),
  [["'./apiFinanceira'", JSON.stringify(apiFinanceiraUrl)]],
)
const wifiQrUrl = await modulo(new URL('../src/utils/wifiQr.ts', import.meta.url))

const { montarPayloadWifiQr } = await import(wifiQrUrl)
const { obterWifiLoja } = await import(wifiApiUrl)

test('monta payload de QR Code Wi-Fi no padrão WPA preservando ponto e escapando separadores', () => {
  assert.equal(
    montarPayloadWifiQr('Peixaria Golfinho', 'SenhaTeste2026.'),
    'WIFI:T:WPA;S:Peixaria Golfinho;P:SenhaTeste2026.;;',
  )
  assert.equal(
    montarPayloadWifiQr('Rede;Loja:1', 'A\\B;C:D'),
    'WIFI:T:WPA;S:Rede\\;Loja\\:1;P:A\\\\B\\;C\\:D;;',
  )
})

test('cliente HTTP do Wi-Fi trata resposta configurada e não configurada', async () => {
  const fetchOriginal = globalThis.fetch
  const urlsChamadas = []

  try {
    globalThis.fetch = async (url) => {
      urlsChamadas.push(String(url))
      return new Response(JSON.stringify({ configurado: false, ssid: null, senha: null }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }

    const naoConfigurado = await obterWifiLoja()
    assert.deepEqual(naoConfigurado, { configurado: false, ssid: null, senha: null })

    globalThis.fetch = async (url) => {
      urlsChamadas.push(String(url))
      return new Response(
        JSON.stringify({
          configurado: true,
          ssid: 'Peixaria-Visitantes',
          senha: 'SenhaFicticia123.',
        }),
        {
          status: 200,
          headers: { 'content-type': 'application/json' },
        },
      )
    }

    const configurado = await obterWifiLoja()
    assert.deepEqual(configurado, {
      configurado: true,
      ssid: 'Peixaria-Visitantes',
      senha: 'SenhaFicticia123.',
    })
    assert.deepEqual(urlsChamadas, ['/api/v1/wifi', '/api/v1/wifi'])
  } finally {
    globalThis.fetch = fetchOriginal
  }
})
