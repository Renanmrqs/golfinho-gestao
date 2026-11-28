const LADO_MAXIMO_PX = 1400
const QUALIDADE_JPEG = 0.82

export async function comprimirImagemParaBase64(
  arquivo: File,
): Promise<{ mimeType: 'image/jpeg'; base64: string }> {
  if (!arquivo.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem válido (foto ou captura).')
  }

  const objetoUrl = URL.createObjectURL(arquivo)
  try {
    const imagem = await new Promise<HTMLImageElement>((resolve, reject) => {
      const elemento = new Image()
      elemento.onload = () => resolve(elemento)
      elemento.onerror = () => reject(new Error('Não foi possível abrir a imagem selecionada.'))
      elemento.src = objetoUrl
    })

    const maiorLado = Math.max(imagem.naturalWidth || 1, imagem.naturalHeight || 1)
    const escala = maiorLado > LADO_MAXIMO_PX ? LADO_MAXIMO_PX / maiorLado : 1
    const largura = Math.max(1, Math.round(imagem.naturalWidth * escala))
    const altura = Math.max(1, Math.round(imagem.naturalHeight * escala))

    const canvas = document.createElement('canvas')
    canvas.width = largura
    canvas.height = altura
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Navegador sem suporte para preparar a imagem.')

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, largura, altura)
    ctx.drawImage(imagem, 0, 0, largura, altura)

    const dataUrl = canvas.toDataURL('image/jpeg', QUALIDADE_JPEG)
    const partes = dataUrl.split(',')
    if (partes.length !== 2 || !partes[1]) {
      throw new Error('Não foi possível converter a imagem para envio.')
    }
    return { mimeType: 'image/jpeg', base64: partes[1] }
  } finally {
    URL.revokeObjectURL(objetoUrl)
  }
}
