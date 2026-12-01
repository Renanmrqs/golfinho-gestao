import type { DadosFechamento } from '../types/fechamentos'
import type { DadosDespesa } from '../types/despesas'
import { somarCentavos } from './financeiro'
import type { Periodo } from './periodo'
import { diferencaDiasInclusiva, filtrarPeriodo, periodoAnteriorEquivalente, periodoValido } from './periodo'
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
  mediaCentavos: number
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

export function construirEvolucaoDashboard(
  fechamentosFiltrados: readonly DadosFechamento[] | null,
  despesasFiltradas: readonly DadosDespesa[] | null,
  periodo: Periodo,
): SerieEvolucao {
  if (!periodoValido(periodo) || fechamentosFiltrados === null) {
    return { modo: 'indisponivel', pontos: [], maximoCentavos: 0, mediaCentavos: 0, picoFaturamento: null }
  }

  const listaFechamentos = fechamentosFiltrados
  const listaDespesas = despesasFiltradas ?? []

  if (periodo.inicio && periodo.fim && periodo.inicio === periodo.fim) {
    const faturamento = somarCentavos(
      listaFechamentos.flatMap((f) => [f.dinheiroCentavos, f.pixCentavos, f.cartaoCentavos]),
    )
    const despesas = somarCentavos(listaDespesas.map((d) => d.valorCentavos))
    if (faturamento === null || despesas === null) {
      return { modo: 'indisponivel', pontos: [], maximoCentavos: 0, mediaCentavos: 0, picoFaturamento: null }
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
      maximoCentavos: faturamento,
      mediaCentavos: faturamento,
      picoFaturamento: faturamento > 0 ? ponto : null,
    }
  }

  if (listaFechamentos.length === 0) {
    return { modo: 'vazio', pontos: [], maximoCentavos: 0, mediaCentavos: 0, picoFaturamento: null }
  }

  const datasFechamentos = [...new Set(listaFechamentos.map((f) => f.data))].sort()
  const inicioEfetivo = periodo.inicio || datasFechamentos[0]
  const fimEfetivo = periodo.fim || datasFechamentos[datasFechamentos.length - 1]

  if (!inicioEfetivo || !fimEfetivo || inicioEfetivo > fimEfetivo) {
    return { modo: 'vazio', pontos: [], maximoCentavos: 0, mediaCentavos: 0, picoFaturamento: null }
  }

  const totalDias = diferencaDiasInclusiva(inicioEfetivo, fimEfetivo)
  const usarDiario = totalDias <= 35

  const entradasPorChave = new Map<string, number[]>()
  for (const f of listaFechamentos) {
    const chave = usarDiario ? f.data : f.data.slice(0, 7)
    const bucket = entradasPorChave.get(chave)
    if (bucket) {
      bucket.push(f.dinheiroCentavos, f.pixCentavos, f.cartaoCentavos)
    } else {
      entradasPorChave.set(chave, [f.dinheiroCentavos, f.pixCentavos, f.cartaoCentavos])
    }
  }

  const todasChaves = [...entradasPorChave.keys()].sort()
  const chaves = usarDiario
    ? todasChaves
    : (todasChaves.length > 12 ? todasChaves.slice(-12) : todasChaves)

  const pontos: PontoEvolucao[] = []
  let maximoCentavos = 0
  let picoFaturamento: PontoEvolucao | null = null

  for (const chave of chaves) {
    const faturamentoCentavos = somarCentavos(entradasPorChave.get(chave) ?? [])
    if (faturamentoCentavos === null) {
      return { modo: 'indisponivel', pontos: [], maximoCentavos: 0, mediaCentavos: 0, picoFaturamento: null }
    }
    const ponto: PontoEvolucao = {
      chave,
      rotuloCurto: usarDiario ? rotuloDiaCurto(chave) : rotuloMesCurto(chave),
      rotuloCompleto: usarDiario ? rotuloDiaCompleto(chave) : rotuloMesCompleto(chave),
      faturamentoCentavos,
      despesasCentavos: 0,
      diferencaCentavos: faturamentoCentavos,
    }
    pontos.push(ponto)
    maximoCentavos = Math.max(maximoCentavos, faturamentoCentavos)
    if (
      faturamentoCentavos > 0 &&
      (picoFaturamento === null || faturamentoCentavos >= picoFaturamento.faturamentoCentavos)
    ) {
      picoFaturamento = ponto
    }
  }

  if (pontos.length === 0) {
    return { modo: 'vazio', pontos: [], maximoCentavos: 0, mediaCentavos: 0, picoFaturamento: null }
  }

  const somaFaturamento = somarCentavos(pontos.map((p) => p.faturamentoCentavos))
  if (somaFaturamento === null) {
    return { modo: 'indisponivel', pontos: [], maximoCentavos: 0, mediaCentavos: 0, picoFaturamento: null }
  }
  const mediaCentavos = Math.round(somaFaturamento / pontos.length)

  return {
    modo: usarDiario ? 'diario' : 'mensal',
    pontos,
    maximoCentavos,
    mediaCentavos,
    picoFaturamento,
  }
}
