import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modulo } from './suporte/modulo.mjs'

const financeiroUrl = await modulo(new URL('../src/utils/financeiro.ts', import.meta.url))
const compartilharUrl = await modulo(
  new URL('../src/utils/compartilharFechamento.ts', import.meta.url),
  [["'./financeiro'", JSON.stringify(financeiroUrl)]],
)

const {
  compartilharImagemFechamento,
  formatarDiaSemanaEData,
  gerarTextoWhatsappFechamento,
  montarUrlWhatsappTexto,
  nomeArquivoFechamentoPng,
} = await import(compartilharUrl)

test('formata dia da semana e data brasileira sem deslocamento de fuso', () => {
  assert.deepEqual(formatarDiaSemanaEData('2026-12-01'), {
    diaSemana: 'Terça-feira',
    dataBr: '01/12/2026',
  })
  assert.deepEqual(formatarDiaSemanaEData('2026-11-29'), {
    diaSemana: 'Domingo',
    dataBr: '29/11/2026',
  })
})

test('gera nome de arquivo PNG padronizado por data', () => {
  assert.equal(
    nomeArquivoFechamentoPng('2026-12-01'),
    'fechamento-peixaria-golfinho-2026-12-01.png',
  )
})

test('gera texto para WhatsApp no modo detalhado com canais, total e autor', () => {
  const texto = gerarTextoWhatsappFechamento(
    {
      data: '2026-12-01',
      pixCentavos: 185000,
      cartaoCentavos: 214050,
      dinheiroCentavos: 92000,
      apenasTotal: false,
    },
    'Vonei',
  )

  assert.ok(texto.includes('*Peixaria Golfinho — Fechamento diário*'))
  assert.ok(texto.includes('Terça-feira, 01/12/2026'))
  assert.ok(texto.includes('Pix:'))
  assert.ok(texto.includes('Cartão:'))
  assert.ok(texto.includes('Dinheiro:'))
  assert.ok(texto.includes('4.910,50'))
  assert.ok(texto.includes('Registrado por Vonei'))
  assert.ok(!texto.includes('caderno'))
})

test('gera texto para WhatsApp no modo caderno deixando explícito que é apenas total', () => {
  const texto = gerarTextoWhatsappFechamento(
    {
      data: '2026-12-01',
      pixCentavos: 0,
      cartaoCentavos: 0,
      dinheiroCentavos: 491050,
      apenasTotal: true,
    },
    'Vonei',
  )

  assert.ok(texto.includes('Registro de caderno · apenas valor total'))
  assert.ok(texto.includes('4.910,50'))
  assert.ok(!texto.includes('• Pix:'))
  assert.ok(!texto.includes('• Cartão:'))
  assert.ok(!texto.includes('• Dinheiro:'))

  const url = montarUrlWhatsappTexto(texto)
  assert.ok(url.startsWith('https://wa.me/?text='))
  assert.ok(decodeURIComponent(url.split('?text=')[1]).includes('Registro de caderno'))
})

test('compartilha no WhatsApp enviando apenas o arquivo PNG sem texto duplicado', async () => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  let payloadRecebido = null

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      canShare: ({ files }) => Array.isArray(files) && files.length === 1,
      share: async (dados) => {
        payloadRecebido = dados
      },
    },
  })

  try {
    const arquivo = new File(['png'], 'fechamento-peixaria-golfinho-2026-12-01.png', {
      type: 'image/png',
    })
    const resultado = await compartilharImagemFechamento(arquivo)
    assert.equal(resultado, 'compartilhado')
    assert.deepEqual(payloadRecebido, { files: [arquivo] })
    assert.equal('text' in payloadRecebido, false)
    assert.equal('title' in payloadRecebido, false)
  } finally {
    if (originalNavigator) {
      Object.defineProperty(globalThis, 'navigator', originalNavigator)
    } else {
      delete globalThis.navigator
    }
  }
})
