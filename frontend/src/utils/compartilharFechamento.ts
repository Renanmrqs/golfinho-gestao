import type { DadosFechamento } from '../types/fechamentos'
import { moeda } from './financeiro'

const DIAS_SEMANA_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
] as const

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

  // Fundo externo claro
  ctx.fillStyle = '#f4f8fb'
  ctx.fillRect(0, 0, W, H)

  // Cartão branco principal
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

  // Cabeçalho azul-marinho / oceano
  const headerH = 230
  const grad = ctx.createLinearGradient(pad, pad, pad + cw, pad + headerH)
  grad.addColorStop(0, '#0a2135')
  grad.addColorStop(0.62, '#0f314d')
  grad.addColorStop(1, '#0a758a')
  ctx.fillStyle = grad
  ctx.fillRect(pad, pad, cw, headerH)

  // Detalhe circular suave no canto
  ctx.beginPath()
  ctx.arc(pad + cw - 40, pad + 30, 150, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(94, 234, 212, 0.08)'
  ctx.fill()

  // Selo marítimo de ondas
  const bx = pad + 44
  const by = pad + 44
  retanguloArredondado(ctx, bx, by, 68, 68, 18)
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.38)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.strokeStyle = '#5eead4'
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(bx + 15, by + 30)
  ctx.quadraticCurveTo(bx + 25, by + 18, bx + 34, by + 30)
  ctx.quadraticCurveTo(bx + 43, by + 42, bx + 53, by + 30)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(bx + 15, by + 46)
  ctx.quadraticCurveTo(bx + 25, by + 34, bx + 34, by + 46)
  ctx.quadraticCurveTo(bx + 43, by + 58, bx + 53, by + 46)
  ctx.stroke()

  // Título e subtítulo
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 38px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText('Peixaria Golfinho', bx + 88, by + 34)

  ctx.fillStyle = '#a5e7ee'
  ctx.font = '600 22px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText('FECHAMENTO DIÁRIO', bx + 88, by + 66)

  // Pílula de data
  const pillY = pad + 144
  const pillText = `${diaSemana}  ·  ${dataBr}`
  ctx.font = '700 26px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  const tw = ctx.measureText(pillText).width
  retanguloArredondado(ctx, bx, pillY, tw + 44, 52, 26)
  ctx.fillStyle = 'rgba(255,255,255,0.15)'
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.fillText(pillText, bx + 22, pillY + 35)

  // Corpo
  const bodyX = pad + 44
  const bodyW = cw - 88
  let y = pad + headerH + 44

  if (!fechamento.apenasTotal) {
    ctx.fillStyle = '#52677a'
    ctx.font = '700 21px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    ctx.fillText('ENTRADAS POR FORMA DE PAGAMENTO', bodyX, y)
    y += 28

    const itens = [
      { nome: 'Pix', valor: fechamento.pixCentavos, cor: '#0a758a' },
      { nome: 'Cartão', valor: fechamento.cartaoCentavos, cor: '#1d6fa5' },
      { nome: 'Dinheiro', valor: fechamento.dinheiroCentavos, cor: '#15803d' },
    ]

    for (const item of itens) {
      retanguloArredondado(ctx, bodyX, y, bodyW, 92, 20)
      ctx.fillStyle = '#f8fbfd'
      ctx.fill()
      ctx.strokeStyle = '#e2edf3'
      ctx.lineWidth = 2
      ctx.stroke()

      retanguloArredondado(ctx, bodyX + 16, y + 20, 10, 52, 5)
      ctx.fillStyle = item.cor
      ctx.fill()

      ctx.fillStyle = '#132c42'
      ctx.font = '700 30px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
      ctx.fillText(item.nome, bodyX + 44, y + 57)

      const valStr = moeda(item.valor)
      ctx.font = '800 34px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
      const vw = ctx.measureText(valStr).width
      ctx.fillStyle = '#0c253b'
      ctx.fillText(valStr, bodyX + bodyW - 26 - vw, y + 58)

      y += 108
    }

    // Barra proporcional dos canais
    const barY = y + 6
    const barH = 14
    const baseTotal = Math.max(totalCentavos, 1)
    let cx = bodyX
    ctx.save()
    retanguloArredondado(ctx, bodyX, barY, bodyW, barH, 7)
    ctx.clip()
    if (totalCentavos <= 0) {
      ctx.fillStyle = '#e2edf3'
      ctx.fillRect(bodyX, barY, bodyW, barH)
    } else {
      for (const item of itens) {
        const segW = (item.valor / baseTotal) * bodyW
        ctx.fillStyle = item.cor
        ctx.fillRect(cx, barY, segW, barH)
        cx += segW
      }
    }
    ctx.restore()

    y = barY + 46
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

  // Bloco de destaque do TOTAL DO DIA
  retanguloArredondado(ctx, bodyX, y, bodyW, 156, 24)
  const totalGrad = ctx.createLinearGradient(bodyX, y, bodyX + bodyW, y + 156)
  totalGrad.addColorStop(0, '#0c253b')
  totalGrad.addColorStop(1, '#0f3d59')
  ctx.fillStyle = totalGrad
  ctx.fill()

  ctx.fillStyle = '#8be4ec'
  ctx.font = '700 22px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText('TOTAL DO DIA', bodyX + 30, y + 48)

  ctx.fillStyle = '#ffffff'
  ctx.font = '800 62px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText(moeda(totalCentavos), bodyX + 30, y + 122)

  // Rodapé
  const footY = pad + ch - 32
  ctx.fillStyle = '#6b7f91'
  ctx.font = '600 21px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  const autorLimpo = nomeAutor?.trim()
  ctx.fillText(autorLimpo ? `Registrado por ${autorLimpo}` : 'Resumo financeiro diário', bodyX, footY)

  const brandRight = 'Golfinho Gestão'
  const brw = ctx.measureText(brandRight).width
  ctx.fillStyle = '#0a758a'
  ctx.font = '700 21px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText(brandRight, bodyX + bodyW - brw, footY)

  ctx.restore()
}

export function gerarArquivoPngFechamento(
  canvas: HTMLCanvasElement,
  dataIso: string,
): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Não foi possível gerar a imagem do fechamento.'))
        return
      }
      resolve(new File([blob], nomeArquivoFechamentoPng(dataIso), { type: 'image/png' }))
    }, 'image/png')
  })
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
  texto: string,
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
        title: 'Fechamento diário — Peixaria Golfinho',
        text: texto,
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
