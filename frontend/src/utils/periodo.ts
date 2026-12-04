import { dataValida } from './financeiro'

export type Periodo = { inicio: string; fim: string }

export type AtalhoPeriodo = 'hoje' | 'ontem' | 'ultimos-7-dias' | 'mes-atual' | 'mes-anterior'

export type PeriodoAnterior = {
  periodo: Periodo
  rotulo: string
}

const MS_POR_DIA = 86_400_000

const NOMES_MESES_CURTOS = [
  'jan', 'fev', 'mar', 'abr', 'mai', 'jun',
  'jul', 'ago', 'set', 'out', 'nov', 'dez',
]

export function somarDiasData(data: string, dias: number): string {
  const instante = new Date(`${data}T12:00:00Z`)
  instante.setUTCDate(instante.getUTCDate() + dias)
  return instante.toISOString().slice(0, 10)
}

export function diferencaDiasInclusiva(inicio: string, fim: string): number {
  const tInicio = Date.parse(`${inicio}T12:00:00Z`)
  const tFim = Date.parse(`${fim}T12:00:00Z`)
  return Math.round((tFim - tInicio) / MS_POR_DIA) + 1
}

function ultimoDiaDoMes(anoMes: string): string {
  const [ano, mes] = anoMes.split('-').map(Number)
  const data = new Date(Date.UTC(ano, mes, 0, 12, 0, 0))
  return data.toISOString().slice(0, 10)
}

function mesAnteriorAnoMes(anoMes: string): string {
  const [ano, mes] = anoMes.split('-').map(Number)
  const data = new Date(Date.UTC(ano, mes - 2, 1, 12, 0, 0))
  return data.toISOString().slice(0, 7)
}

function formatarCurtoBr(data: string): string {
  const [, mes, dia] = data.split('-')
  return `${dia}/${mes}`
}

export function periodoRapido(atalho: AtalhoPeriodo, hoje: string): Periodo {
  if (!dataValida(hoje)) throw new Error('Informe uma data válida para calcular o período.')
  if (atalho === 'hoje') return { inicio: hoje, fim: hoje }
  if (atalho === 'ontem') {
    const ontem = somarDiasData(hoje, -1)
    return { inicio: ontem, fim: ontem }
  }
  if (atalho === 'ultimos-7-dias') return { inicio: somarDiasData(hoje, -6), fim: hoje }
  const inicioMes = `${hoje.slice(0, 7)}-01`
  if (atalho === 'mes-atual') return { inicio: inicioMes, fim: hoje }
  // UTC evita que o fuso do computador altere os limites do calendário.
  const fim = ultimoDiaDoMes(mesAnteriorAnoMes(hoje.slice(0, 7)))
  return { inicio: `${fim.slice(0, 7)}-01`, fim }
}

export function periodoAnteriorEquivalente(periodo: Periodo): PeriodoAnterior | null {
  if (!periodo.inicio || !periodo.fim || !periodoValido(periodo)) return null
  const { inicio, fim } = periodo

  // 1 dia exato -> compara com o dia imediatamente anterior
  if (inicio === fim) {
    const ontem = somarDiasData(inicio, -1)
    return {
      periodo: { inicio: ontem, fim: ontem },
      rotulo: `vs. dia anterior (${formatarCurtoBr(ontem)})`,
    }
  }

  const anoMesInicio = inicio.slice(0, 7)
  const anoMesFim = fim.slice(0, 7)

  // Mesmo mês iniciando no dia 01 -> mês fechado ou acumulado "mês até dia X"
  if (anoMesInicio === anoMesFim && inicio.endsWith('-01')) {
    const prevAnoMes = mesAnteriorAnoMes(anoMesInicio)
    const prevInicio = `${prevAnoMes}-01`
    const prevUltimo = ultimoDiaDoMes(prevAnoMes)

    if (fim === ultimoDiaDoMes(anoMesInicio)) {
      const [anoPrev, mesPrev] = prevAnoMes.split('-').map(Number)
      return {
        periodo: { inicio: prevInicio, fim: prevUltimo },
        rotulo: `vs. ${NOMES_MESES_CURTOS[mesPrev - 1]}/${anoPrev}`,
      }
    }

    const diaAlvo = Number(fim.slice(8, 10))
    const ultimoDiaPrevNum = Number(prevUltimo.slice(8, 10))
    const diaEquivalente = String(Math.min(diaAlvo, ultimoDiaPrevNum)).padStart(2, '0')
    const prevFim = `${prevAnoMes}-${diaEquivalente}`
    return {
      periodo: { inicio: prevInicio, fim: prevFim },
      rotulo: `vs. ${formatarCurtoBr(prevInicio)} a ${formatarCurtoBr(prevFim)}`,
    }
  }

  // Qualquer outro intervalo fechado de N dias -> N dias imediatamente anteriores
  const dias = diferencaDiasInclusiva(inicio, fim)
  const prevFim = somarDiasData(inicio, -1)
  const prevInicio = somarDiasData(inicio, -dias)
  return {
    periodo: { inicio: prevInicio, fim: prevFim },
    rotulo: `vs. ${formatarCurtoBr(prevInicio)} a ${formatarCurtoBr(prevFim)}`,
  }
}

export function periodoValido({ inicio, fim }: Periodo): boolean {
  return (!inicio || dataValida(inicio)) && (!fim || dataValida(fim))
    && (!inicio || !fim || inicio <= fim)
}

export function filtrarPeriodo<T extends { data: string }>(registros: readonly T[], periodo: Periodo): T[] {
  if (!periodoValido(periodo)) return []
  return registros.filter(({ data }) => (!periodo.inicio || data >= periodo.inicio)
    && (!periodo.fim || data <= periodo.fim))
}
