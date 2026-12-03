function escaparCampoWifi(valor: string): string {
  return valor.replace(/([\\;,:"])/g, '\\$1')
}

export function montarPayloadWifiQr(ssid: string, senha: string): string {
  return `WIFI:T:WPA;S:${escaparCampoWifi(ssid)};P:${escaparCampoWifi(senha)};;`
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

export function desenharPlaquinhaWifi(
  canvas: HTMLCanvasElement,
  qrCanvas: HTMLCanvasElement,
  ssid: string,
  senha: string,
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const W = 900
  const H = 1160
  canvas.width = W
  canvas.height = H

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
  const headerH = 215
  const grad = ctx.createLinearGradient(pad, pad, pad + cw, pad + headerH)
  grad.addColorStop(0, '#0a2135')
  grad.addColorStop(0.62, '#0f314d')
  grad.addColorStop(1, '#0a758a')
  ctx.fillStyle = grad
  ctx.fillRect(pad, pad, cw, headerH)

  ctx.textAlign = 'center'
  ctx.fillStyle = '#a5e7ee'
  ctx.font = '700 22px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText('PEIXARIA GOLFINHO', W / 2, pad + 68)

  ctx.fillStyle = '#ffffff'
  ctx.font = '800 44px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText('Wi-Fi para Clientes', W / 2, pad + 126)

  ctx.fillStyle = '#d6f5f8'
  ctx.font = '600 23px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText('Aponte a câmera do celular para conectar automaticamente', W / 2, pad + 174)

  // Moldura do QR Code
  const qrSize = 420
  const qrBoxSize = qrSize + 44
  const qrBoxX = (W - qrBoxSize) / 2
  const qrBoxY = pad + headerH + 46

  retanguloArredondado(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 28)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = '#d7e6ef'
  ctx.stroke()

  ctx.drawImage(qrCanvas, qrBoxX + 22, qrBoxY + 22, qrSize, qrSize)

  // Blocos de Rede e Senha
  const bodyX = pad + 56
  const bodyW = cw - 112
  let y = qrBoxY + qrBoxSize + 40

  const campos = [
    { rotulo: 'REDE WI-FI', valor: ssid },
    { rotulo: 'SENHA', valor: senha },
  ]

  for (const campo of campos) {
    retanguloArredondado(ctx, bodyX, y, bodyW, 114, 22)
    ctx.fillStyle = '#f8fbfd'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = '#e2edf3'
    ctx.stroke()

    ctx.textAlign = 'left'
    ctx.fillStyle = '#52677a'
    ctx.font = '700 20px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    ctx.fillText(campo.rotulo, bodyX + 28, y + 40)

    ctx.fillStyle = '#0c253b'
    ctx.font = '800 36px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    ctx.fillText(campo.valor, bodyX + 28, y + 88, bodyW - 56)

    y += 130
  }

  // Rodapé
  const footY = pad + ch - 30
  ctx.textAlign = 'center'
  ctx.fillStyle = '#6b7f91'
  ctx.font = '600 20px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
  ctx.fillText('Golfinho Gestão · Acesso Wi-Fi da loja', W / 2, footY)

  ctx.restore()
}

export function gerarArquivoPlaquinhaWifiPng(canvas: HTMLCanvasElement): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Não foi possível gerar a plaquinha do Wi-Fi.'))
        return
      }
      resolve(new File([blob], 'wifi-peixaria-golfinho.png', { type: 'image/png' }))
    }, 'image/png')
  })
}
