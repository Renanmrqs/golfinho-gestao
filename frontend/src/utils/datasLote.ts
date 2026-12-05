import { dataValida } from './financeiro'

const MESES_CURTOS = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
]

const MESES_EXTENSO = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

export function anoMesValido(valor: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(valor)
}

function diasNoMes(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate()
}

export function aplicarAnoEmData(iso: string, novoAno: number): string {
  if (!dataValida(iso) || !Number.isInteger(novoAno) || novoAno < 2000 || novoAno > 2100) {
    return iso
  }
  const [, mesStr, diaStr] = iso.split('-')
  const mes = Number(mesStr)
  const dia = Math.min(Number(diaStr), diasNoMes(novoAno, mes))
  return `${String(novoAno).padStart(4, '0')}-${mesStr}-${String(dia).padStart(2, '0')}`
}

export function aplicarMesAnoEmData(iso: string, anoMes: string): string {
  if (!dataValida(iso) || !anoMesValido(anoMes)) {
    return iso
  }
  const [anoStr, mesStr] = anoMes.split('-')
  const ano = Number(anoStr)
  const mes = Number(mesStr)
  const diaOriginal = Number(iso.split('-')[2])
  const dia = Math.min(diaOriginal, diasNoMes(ano, mes))
  return `${anoStr}-${mesStr}-${String(dia).padStart(2, '0')}`
}

export function formatarMesCurto(isoOuAnoMes: string): string {
  const trecho = isoOuAnoMes.slice(0, 7)
  if (!anoMesValido(trecho)) return isoOuAnoMes
  const [anoStr, mesStr] = trecho.split('-')
  const idx = Number(mesStr) - 1
  return `${MESES_CURTOS[idx]}/${anoStr}`
}

export function formatarMesExtenso(isoOuAnoMes: string): string {
  const trecho = isoOuAnoMes.slice(0, 7)
  if (!anoMesValido(trecho)) return isoOuAnoMes
  const [anoStr, mesStr] = trecho.split('-')
  const idx = Number(mesStr) - 1
  return `${MESES_EXTENSO[idx]} ${anoStr}`
}

export function mesAtualIso(agora = new Date()): string {
  const ano = agora.getFullYear()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  return `${ano}-${mes}`
}
