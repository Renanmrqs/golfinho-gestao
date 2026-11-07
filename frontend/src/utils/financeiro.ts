export function dataValida(data: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || data.startsWith('0000')) return false
  const instante = new Date(`${data}T00:00:00Z`)
  return Number.isFinite(instante.getTime()) && instante.toISOString().slice(0, 10) === data
}

export function paraCentavos(texto: string): number | null {
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(texto)) return null
  const [reais, fracao = ''] = texto.replace(',', '.').split('.')
  const centavos = Number(reais) * 100 + Number(fracao.padEnd(2, '0'))
  return Number.isSafeInteger(centavos) ? centavos : null
}

export function somarCentavos(valores: readonly number[]): number | null {
  let total = 0
  for (const valor of valores) {
    if (!Number.isSafeInteger(valor) || valor < 0 || !Number.isSafeInteger(total + valor)) return null
    total += valor
  }
  return total
}

export function moeda(centavos: number): string {
  return (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
