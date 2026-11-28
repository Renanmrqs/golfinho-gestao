import type { DadosFechamento } from '../types/fechamentos'
import type { DadosDespesa } from '../types/despesas'
import { somarCentavos } from './financeiro'
import type { Periodo } from './periodo'
import { diferencaDiasInclusiva, filtrarPeriodo, periodoAnteriorEquivalente, periodoValido, somarDiasData } from './periodo'
import type { ResumoDashboard } from './resumoDashboard'
import { resumirDashboard } from './resumoDashboard'

export type VariacaoIndicador = {
  anteriorCentavos: number
  diferencaCentavos: number
  percentual: number | null
}

export type ComparativoDashboard = {
  rotulo: string
  faturamento: VariacaoIndicador | null
  despesas: VariacaoIndicador | null
  diferenca: { anteriorCentavos: number; diferencaCentavos: number } | null
}

export type PontoEvolucao = {
  chave: string
  rotuloCurto: string
  rotuloCompleto: string
  faturamentoCentavos: number
  despesasCentavos: number
  diferencaCentavos: number
}

export type SerieEvolucao = {
  modo: 'diario' | 'mensal' | 'unico-dia' | 'vazio' | 'indisponivel'
  pontos: PontoEvolucao[]
  maximoCentavos: number
  picoFaturamento: PontoEvolucao | null
}

const MESES_CURTOS = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
]

function calcularVariacao(atual: number | null, anterior: number | null): VariacaoIndicador | null {
  if (atual === null || anterior === null) return null
  const diferencaCentavos = atual - anterior
  if (!Number.isSafeInteger(diferencaCentavos)) return null
  const percentual = anterior === 0 ? null : ((atual - anterior) / anterior) * 100
  return { anteriorCentavos: anterior, diferencaCentavos, percentual }
}

export function compararDashboardPeriodoAnterior(
  fechamentosTodos: readonly DadosFechamento[] | null,
  despesasTodas: readonly DadosDespesa[] | null,
  periodoAtual: Periodo,
  resumoAtual: ResumoDashboard,
): ComparativoDashboard | null {
  const equivalente = periodoAnteriorEquivalente(periodoAtual)
  if (!equivalente) return null

  const fechamentosAnt = fechamentosTodos === null ? null : filtrarPeriodo(fechamentosTodos, equivalente.periodo)
  const despesasAnt = despesasTodas === null ? null : filtrarPeriodo(despesasTodas, equivalente.periodo)
  const resumoAnt = resumirDashboard(fechamentosAnt, despesasAnt)

  const faturamento = calcularVariacao(resumoAtual.faturamentoCentavos, resumoAnt.faturamentoCentavos)
  const despesas = calcularVariacao(resumoAtual.despesasCentavos, resumoAnt.despesasCentavos)
  const diferenca =
    resumoAtual.diferencaCentavos !== null &&
    resumoAnt.diferencaCentavos !== null &&
    Number.isSafeInteger(resumoAtual.diferencaCentavos - resumoAnt.diferencaCentavos)
      ? {
          anteriorCentavos: resumoAnt.diferencaCentavos,
          diferencaCentavos: resumoAtual.diferencaCentavos - resumoAnt.diferencaCentavos,
        }
      : null

  if (!faturamento && !despesas && !diferenca) return null

  return {
    rotulo: equivalente.rotulo,
    faturamento,
    despesas,
    diferenca,
  }
}

function rotuloDiaCurto(data: string): string {
  const [, mes, dia] = data.split('-')
  return `${dia}/${mes}`
}

function rotuloDiaCompleto(data: string): string {
  return data.split('-').reverse().join('/')
}

function rotuloMesCurto(anoMes: string): string {
  const [ano, mes] = anoMes.split('-').map(Number)
  return `${MESES_CURTOS[mes - 1]}/${ano.toString().slice(2)}`
}

function rotuloMesCompleto(anoMes: string): string {
  const [ano, mes] = anoMes.split('-').map(Number)
  return `${MESES_CURTOS[mes - 1]} de ${ano}`
}

function proximoAnoMes(anoMes: string): string {
  const [ano, mes] = anoMes.split('-').map(Number)
  const data = new Date(Date.UTC(ano, mes, 1, 12, 0, 0))
  return data.toISOString().slice(0, 7)
}

function listarMesesEntre(inicioAnoMes: string, fimAnoMes: string): string[] {
  const meses: string[] = []
  let atual = inicioAnoMes
  while (atual <= fimAnoMes && meses.length <= 240) {
    meses.push(atual)
    atual = proximoAnoMes(atual)
  }
  return meses.length > 12 ? meses.slice(-12) : meses
}

export function construirEvolucaoDashboard(
  fechamentosFiltrados: readonly DadosFechamento[] | null,
  despesasFiltradas: readonly DadosDespesa[] | null,
  periodo: Periodo,
): SerieEvolucao {
  if (!periodoValido(periodo) || (fechamentosFiltrados === null && despesasFiltradas === null)) {
    return { modo: 'indisponivel', pontos: [], maximoCentavos: 0, picoFaturamento: null }
  }

  const listaFechamentos = fechamentosFiltrados ?? []
  const listaDespesas = despesasFiltradas ?? []

  if (periodo.inicio && periodo.fim && periodo.inicio === periodo.fim) {
    const faturamento = somarCentavos(
      listaFechamentos.flatMap((f) => [f.dinheiroCentavos, f.pixCentavos, f.cartaoCentavos]),
    )
    const despesas = somarCentavos(listaDespesas.map((d) => d.valorCentavos))
    if (faturamento === null || despesas === null) {
      return { modo: 'indisponivel', pontos: [], maximoCentavos: 0, picoFaturamento: null }
    }
    const ponto: PontoEvolucao = {
      chave: periodo.inicio,
      rotuloCurto: rotuloDiaCurto(periodo.inicio),
      rotuloCompleto: rotuloDiaCompleto(periodo.inicio),
      faturamentoCentavos: faturamento,
      despesasCentavos: despesas,
      diferencaCentavos: faturamento - despesas,
    }
    return {
      modo: 'unico-dia',
      pontos: [ponto],
      maximoCentavos: Math.max(faturamento, despesas),
      picoFaturamento: faturamento > 0 ? ponto : null,
    }
  }

  // Descobrir limites efetivos das datas quando o filtro estiver aberto
  const datas = [
    ...listaFechamentos.map((f) => f.data),
    ...listaDespesas.map((d) => d.data),
  ].sort()

  const inicioEfetivo = periodo.inicio || datas[0] || ''
  const fimEfetivo = periodo.fim || datas[datas.length - 1] || ''

  if (!inicioEfetivo || !fimEfetivo || inicioEfetivo > fimEfetivo) {
    return { modo: 'vazio', pontos: [], maximoCentavos: 0, picoFaturamento: null }
  }

  const totalDias = diferencaDiasInclusiva(inicioEfetivo, fimEfetivo)
  const usarDiario = totalDias <= 35

  const chaves: string[] = []
  if (usarDiario) {
    for (let i = 0; i < totalDias; i++) {
      chaves.push(somarDiasData(inicioEfetivo, i))
    }
  } else {
    chaves.push(...listarMesesEntre(inicioEfetivo.slice(0, 7), fimEfetivo.slice(0, 7)))
  }

  const entradasPorChave = new Map<string, number[]>()
  const saidasPorChave = new Map<string, number[]>()
  for (const chave of chaves) {
    entradasPorChave.set(chave, [])
    saidasPorChave.set(chave, [])
  }

  for (const f of listaFechamentos) {
    const chave = usarDiario ? f.data : f.data.slice(0, 7)
    const bucket = entradasPorChave.get(chave)
    if (bucket) bucket.push(f.dinheiroCentavos, f.pixCentavos, f.cartaoCentavos)
  }

  for (const d of listaDespesas) {
    const chave = usarDiario ? d.data : d.data.slice(0, 7)
    const bucket = saidasPorChave.get(chave)
    if (bucket) bucket.push(d.valorCentavos)
  }

  const pontos: PontoEvolucao[] = []
  let maximoCentavos = 0
  let picoFaturamento: PontoEvolucao | null = null

  for (const chave of chaves) {
    const faturamentoCentavos = somarCentavos(entradasPorChave.get(chave) ?? [])
    const despesasCentavos = somarCentavos(saidasPorChave.get(chave) ?? [])
    if (faturamentoCentavos === null || despesasCentavos === null) {
      return { modo: 'indisponivel', pontos: [], maximoCentavos: 0, picoFaturamento: null }
    }
    const ponto: PontoEvolucao = {
      chave,
      rotuloCurto: usarDiario ? rotuloDiaCurto(chave) : rotuloMesCurto(chave),
      rotuloCompleto: usarDiario ? rotuloDiaCompleto(chave) : rotuloMesCompleto(chave),
      faturamentoCentavos,
      despesasCentavos,
      diferencaCentavos: faturamentoCentavos - despesasCentavos,
    }
    pontos.push(ponto)
    maximoCentavos = Math.max(maximoCentavos, faturamentoCentavos, despesasCentavos)
    if (
      faturamentoCentavos > 0 &&
      (picoFaturamento === null || faturamentoCentavos >= picoFaturamento.faturamentoCentavos)
    ) {
      picoFaturamento = ponto
    }
  }

  if (maximoCentavos === 0 && datas.length === 0) {
    return { modo: 'vazio', pontos: [], maximoCentavos: 0, picoFaturamento: null }
  }

  return {
    modo: usarDiario ? 'diario' : 'mensal',
    pontos,
    maximoCentavos,
    picoFaturamento,
  }
}
