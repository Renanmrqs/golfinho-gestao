import { dataValida } from './financeiro'

export type Periodo = { inicio: string; fim: string }

export type AtalhoPeriodo = 'hoje' | 'mes-atual' | 'mes-anterior'

export function periodoRapido(atalho: AtalhoPeriodo, hoje: string): Periodo {
  if (!dataValida(hoje)) throw new Error('Informe uma data válida para calcular o período.')
  if (atalho === 'hoje') return { inicio: hoje, fim: hoje }
  const inicioMes = `${hoje.slice(0, 7)}-01`
  if (atalho === 'mes-atual') return { inicio: inicioMes, fim: hoje }
  // UTC evita que o fuso do computador altere os limites do calendário.
  const ultimoDia = new Date(`${inicioMes}T12:00:00Z`)
  ultimoDia.setUTCDate(0)
  const fim = ultimoDia.toISOString().slice(0, 10)
  return { inicio: `${fim.slice(0, 7)}-01`, fim }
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
