import type { DadosFechamento } from '../types/fechamentos'
import { moeda } from './financeiro'
import type { ResumoMeiosPagamento } from './resumoDashboard'

const DIAS_SEMANA_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
] as const

const DOLPHIN_SVG_PATH =
  'M14 45 C15 28, 25 18, 37 18 C45 18, 50 23, 52 29 L56 32 C56 34, 53 35, 49 34 C46 33, 43 32, 40 33 L36 39 C35 40, 33 39, 34 36 L35 32 C28 32, 23 36, 20 43 L24 47 C21 48, 17 47, 15 45 L10 47 C11 44, 12 43, 14 45 Z M27 19 L23 12 C28 12, 32 15, 34 18 Z'

export function formatarDiaSemanaEData(dataIso: string): { diaSemana: string; dataBr: string } {
  const partes = dataIso.split('-')
  if (partes.length !== 3) {
    return { diaSemana: 'Fechamento', dataBr: dataIso }
  }
  const [anoStr, mesStr, diaStr] = partes
  const ano = Number(anoStr)
  const mes = Number(mesStr)
  const dia = Number(diaStr)
  const dataBr = `${diaStr}/${mesStr}/${anoStr}`
  if (!Number.isInteger(ano) || !Number.isInteger(mes) || !Number.isInteger(dia)) {
    return { diaSemana: 'Fechamento', dataBr }
  }
  const dataUtc = new Date(Date.UTC(ano, mes - 1, dia))
  const diaSemana = DIAS_SEMANA_PT[dataUtc.getUTCDay()] ?? 'Fechamento'
  return { diaSemana, dataBr }
}

export function nomeArquivoFechamentoPng(dataIso: string): string {
  const limpa = dataIso.replace(/[^0-9-]/g, '') || 'dia'
  return `fechamento-peixaria-golfinho-${limpa}.png`
}

export function gerarTextoWhatsappFechamento(
  fechamento: DadosFechamento,
  nomeAutor?: string,
): string {
  const { diaSemana, dataBr } = formatarDiaSemanaEData(fechamento.data)
  const totalCentavos =
    fechamento.dinheiroCentavos + fechamento.pixCentavos + fechamento.cartaoCentavos

  const linhas = [
    '*Peixaria Golfinho — Fechamento diário*',
    `${diaSemana}, ${dataBr}`,
  ]

  if (fechamento.apenasTotal) {
    linhas.push('_(Registro de caderno · apenas valor total)_')
  } else {
    linhas.push(
      '',
      `• Pix: ${moeda(fechamento.pixCentavos)}`,
      `• Cartão: ${moeda(fechamento.cartaoCentavos)}`,
      `• Dinheiro: ${moeda(fechamento.dinheiroCentavos)}`,
    )
  }

  linhas.push('', `*Total do dia: ${moeda(totalCentavos)}*`)

  const autorLimpo = nomeAutor?.trim()
  if (autorLimpo) {
    linhas.push(`Registrado por ${autorLimpo}`)
  }

  return linhas.join('\n')
}

export function montarUrlWhatsappTexto(texto: string): string {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`
}

function retanguloArredondado(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function desenharLogoGolfinhoCanvas(ctx: CanvasRenderingContext2D, x: number, y: number, tamanho: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(tamanho / 64, tamanho / 64)
  if (typeof Path2D !== 'undefined') {
    ctx.fillStyle = '#5eead4'
    ctx.fill(new Path2D(DOLPHIN_SVG_PATH))
  }
  ctx.restore()
}

function desenharCabecalhoCartao(
  ctx: CanvasRenderingContext2D,
  pad: number,
  cw: number,
  headerH: number,
  subtitulo: string,
  pilulaTexto: string,
) {
  const grad = ctx.createLinearGradient(pad, pad, pad + cw, pad + headerH)
  grad.addColorStop(0, '#0a2239')
  grad.addColorStop(0.62, '#0f3454')
  grad.addColorStop(1, '#134e6f')
  ctx.fillStyle = grad
  ctx.fillRect(pad, pad, cw, headerH)

  ctx.beginPath()
  ctx.arc(pad + cw - 40, pad + 30, 150, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(94, 234, 212, 0.08)'
  ctx.fill()

  const bx = pad + 44
  const by = pad + 44
  retanguloArredondado(ctx, bx, by, 68, 68, 18)
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.38)'
  ctx.lineWidth = 2
  ctx.stroke()
  desenharLogoGolfinhoCanvas(ctx, bx + 10, by + 10, 48)

  ctx.fillStyle = '#ffffff'
  ctx.font = '800 38px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText('Peixaria Golfinho', bx + 88, by + 34)

  ctx.fillStyle = '#a5e7ee'
  ctx.font = '700 21px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText(subtitulo, bx + 88, by + 66)

  const pillY = pad + 144
  ctx.font = '700 25px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  const tw = ctx.measureText(pilulaTexto).width
  retanguloArredondado(ctx, bx, pillY, tw + 44, 52, 26)
  ctx.fillStyle = 'rgba(255,255,255,0.15)'
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.fillText(pilulaTexto, bx + 22, pillY + 35)
}

function desenharCanaisEBarra(
  ctx: CanvasRenderingContext2D,
  x: number,
  yInicial: number,
  w: number,
  pixCentavos: number,
  cartaoCentavos: number,
  dinheiroCentavos: number,
  totalCentavos: number,
): number {
  let y = yInicial
  ctx.fillStyle = '#52677a'
  ctx.font = '700 21px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText('ENTRADAS POR FORMA DE PAGAMENTO', x, y)
  y += 28

  const itens = [
    { nome: 'Pix', valor: pixCentavos, cor: '#0d9488' },
    { nome: 'Cartão', valor: cartaoCentavos, cor: '#0284c7' },
    { nome: 'Dinheiro', valor: dinheiroCentavos, cor: '#f59e0b' },
  ]

  for (const item of itens) {
    retanguloArredondado(ctx, x, y, w, 92, 20)
    ctx.fillStyle = '#f8fbfd'
    ctx.fill()
    ctx.strokeStyle = '#e2edf3'
    ctx.lineWidth = 2
    ctx.stroke()

    retanguloArredondado(ctx, x + 16, y + 20, 10, 52, 5)
    ctx.fillStyle = item.cor
    ctx.fill()

    ctx.fillStyle = '#132c42'
    ctx.font = '700 30px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    ctx.fillText(item.nome, x + 44, y + 57)

    const valStr = moeda(item.valor)
    ctx.font = '800 34px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    const vw = ctx.measureText(valStr).width
    ctx.fillStyle = '#0c253b'
    ctx.fillText(valStr, x + w - 26 - vw, y + 58)

    y += 108
  }

  const barY = y + 6
  const barH = 14
  const baseTotal = Math.max(totalCentavos, 1)
  let cx = x
  ctx.save()
  retanguloArredondado(ctx, x, barY, w, barH, 7)
  ctx.clip()
  if (totalCentavos <= 0) {
    ctx.fillStyle = '#e2edf3'
    ctx.fillRect(x, barY, w, barH)
  } else {
    for (const item of itens) {
      const segW = (item.valor / baseTotal) * w
      ctx.fillStyle = item.cor
      ctx.fillRect(cx, barY, segW, barH)
      cx += segW
    }
  }
  ctx.restore()

  return barY + 46
}

function desenharRodapeCartao(
  ctx: CanvasRenderingContext2D,
  x: number,
  w: number,
  footY: number,
  esquerda: string,
) {
  ctx.fillStyle = '#6b7f91'
  ctx.font = '600 21px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText(esquerda, x, footY)

  const brandRight = 'Golfinho Gestão'
  const brw = ctx.measureText(brandRight).width
  ctx.fillStyle = '#0a758a'
  ctx.font = '700 21px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText(brandRight, x + w - brw, footY)
}

export function desenharCartaoFechamento(
  canvas: HTMLCanvasElement,
  fechamento: DadosFechamento,
  nomeAutor?: string,
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const W = 900
  const H = 1040
  canvas.width = W
  canvas.height = H

  const { diaSemana, dataBr } = formatarDiaSemanaEData(fechamento.data)
  const totalCentavos =
    fechamento.dinheiroCentavos + fechamento.pixCentavos + fechamento.cartaoCentavos

  ctx.fillStyle = '#f4f8fb'
  ctx.fillRect(0, 0, W, H)

  const pad = 34
  const cw = W - pad * 2
  const ch = H - pad * 2
  ctx.save()
  retanguloArredondado(ctx, pad, pad, cw, ch, 32)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#d7e6ef'
  ctx.stroke()
  ctx.clip()

  const headerH = 230
  desenharCabecalhoCartao(ctx, pad, cw, headerH, 'FECHAMENTO DIÁRIO', `${diaSemana}  ·  ${dataBr}`)

  const bodyX = pad + 44
  const bodyW = cw - 88
  let y = pad + headerH + 44

  if (!fechamento.apenasTotal) {
    y = desenharCanaisEBarra(
      ctx,
      bodyX,
      y,
      bodyW,
      fechamento.pixCentavos,
      fechamento.cartaoCentavos,
      fechamento.dinheiroCentavos,
      totalCentavos,
    )
  } else {
    retanguloArredondado(ctx, bodyX, y, bodyW, 332, 24)
    ctx.fillStyle = '#fffbeb'
    ctx.fill()
    ctx.strokeStyle = '#f5d08a'
    ctx.lineWidth = 2.5
    ctx.stroke()

    const badgeText = 'REGISTRO DE CADERNO · SÓ TOTAL'
    ctx.font = '800 22px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    const bw = ctx.measureText(badgeText).width
    retanguloArredondado(ctx, bodyX + 28, y + 32, bw + 34, 46, 23)
    ctx.fillStyle = '#b45309'
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.fillText(badgeText, bodyX + 45, y + 63)

    ctx.fillStyle = '#78350f'
    ctx.font = '700 30px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    ctx.fillText('Lançado apenas com o valor total', bodyX + 28, y + 132)

    ctx.fillStyle = '#92400e'
    ctx.font = '500 25px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    ctx.fillText('Este dia foi registrado no modo caderno,', bodyX + 28, y + 184)
    ctx.fillText('sem separação de Pix, Cartão e Dinheiro.', bodyX + 28, y + 220)

    ctx.fillStyle = '#b45309'
    ctx.font = '600 22px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    ctx.fillText('Pix · Cartão · Dinheiro: não detalhados neste registro', bodyX + 28, y + 286)

    y += 374
  }

  retanguloArredondado(ctx, bodyX, y, bodyW, 156, 24)
  const totalGrad = ctx.createLinearGradient(bodyX, y, bodyX + bodyW, y + 156)
  totalGrad.addColorStop(0, '#0a2239')
  totalGrad.addColorStop(1, '#134e6f')
  ctx.fillStyle = totalGrad
  ctx.fill()

  ctx.fillStyle = '#8be4ec'
  ctx.font = '700 22px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText('TOTAL DO DIA', bodyX + 30, y + 48)

  ctx.fillStyle = '#ffffff'
  ctx.font = '800 62px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText(moeda(totalCentavos), bodyX + 30, y + 122)

  const autorLimpo = nomeAutor?.trim()
  desenharRodapeCartao(
    ctx,
    bodyX,
    bodyW,
    pad + ch - 32,
    autorLimpo ? `Registrado por ${autorLimpo}` : 'Resumo financeiro diário',
  )

  ctx.restore()
}

export type DadosCartaoPeriodo = {
  rotuloPeriodo: string
  faturamentoCentavos: number
  quantidadeFechamentos: number
  meiosPagamento: ResumoMeiosPagamento | null
  despesasCentavos: number
  quantidadeDespesas: number
  balancoCentavos: number
}

export function desenharCartaoResumoPeriodo(
  canvas: HTMLCanvasElement,
  dados: DadosCartaoPeriodo,
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const W = 900
  const H = 1040
  canvas.width = W
  canvas.height = H

  ctx.fillStyle = '#f4f8fb'
  ctx.fillRect(0, 0, W, H)

  const pad = 34
  const cw = W - pad * 2
  const ch = H - pad * 2
  ctx.save()
  retanguloArredondado(ctx, pad, pad, cw, ch, 32)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#d7e6ef'
  ctx.stroke()
  ctx.clip()

  const headerH = 230
  desenharCabecalhoCartao(ctx, pad, cw, headerH, 'RESUMO DO PERÍODO', dados.rotuloPeriodo)

  const bodyX = pad + 44
  const bodyW = cw - 88
  let y = pad + headerH + 44

  const pix = dados.meiosPagamento?.pixCentavos ?? 0
  const cartao = dados.meiosPagamento?.cartaoCentavos ?? 0
  const dinheiro = dados.meiosPagamento?.dinheiroCentavos ?? 0
  const totalCanais = dados.meiosPagamento?.totalCentavos ?? 0

  y = desenharCanaisEBarra(ctx, bodyX, y, bodyW, pix, cartao, dinheiro, totalCanais)

  const temDespesas = dados.quantidadeDespesas > 0
  const boxH = temDespesas ? 168 : 156
  retanguloArredondado(ctx, bodyX, y, bodyW, boxH, 24)
  const totalGrad = ctx.createLinearGradient(bodyX, y, bodyX + bodyW, y + boxH)
  totalGrad.addColorStop(0, '#0a2239')
  totalGrad.addColorStop(1, '#134e6f')
  ctx.fillStyle = totalGrad
  ctx.fill()

  ctx.fillStyle = '#8be4ec'
  ctx.font = '700 22px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText(
    `FATURAMENTO (${dados.quantidadeFechamentos} ${dados.quantidadeFechamentos === 1 ? 'DIA' : 'DIAS'})`,
    bodyX + 30,
    y + 44,
  )

  ctx.fillStyle = '#ffffff'
  ctx.font = '800 56px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText(moeda(dados.faturamentoCentavos), bodyX + 30, y + 110)

  if (temDespesas) {
    ctx.fillStyle = '#cbd5e1'
    ctx.font = '600 22px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    ctx.fillText(
      `Despesas: ${moeda(dados.despesasCentavos)}  ·  Balanço simples: ${moeda(dados.balancoCentavos)}`,
      bodyX + 30,
      y + 146,
    )
  }

  desenharRodapeCartao(ctx, bodyX, bodyW, pad + ch - 32, 'Resumo gerado no painel')
  ctx.restore()
}

export function gerarArquivoPngComNome(
  canvas: HTMLCanvasElement,
  nomeArquivo: string,
): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Não foi possível gerar a imagem.'))
        return
      }
      resolve(new File([blob], nomeArquivo, { type: 'image/png' }))
    }, 'image/png')
  })
}

export function gerarArquivoPngFechamento(
  canvas: HTMLCanvasElement,
  dataIso: string,
): Promise<File> {
  return gerarArquivoPngComNome(canvas, nomeArquivoFechamentoPng(dataIso))
}

export function baixarArquivoPng(arquivo: File): void {
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement('a')
  link.href = url
  link.download = arquivo.name
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export type ResultadoCompartilhamento = 'compartilhado' | 'cancelado' | 'fallback_download'

export async function compartilharImagemFechamento(
  arquivo: File,
): Promise<ResultadoCompartilhamento> {
  const nav = typeof navigator !== 'undefined' ? navigator : undefined
  if (
    nav &&
    typeof nav.share === 'function' &&
    typeof nav.canShare === 'function' &&
    nav.canShare({ files: [arquivo] })
  ) {
    try {
      await nav.share({
        files: [arquivo],
      })
      return 'compartilhado'
    } catch (erro) {
      if (erro instanceof DOMException && erro.name === 'AbortError') {
        return 'cancelado'
      }
      throw erro
    }
  }

  baixarArquivoPng(arquivo)
  return 'fallback_download'
}
