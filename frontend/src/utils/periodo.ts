import { dataValida } from './financeiro'

export type Periodo = { inicio: string; fim: string }

export function periodoValido({ inicio, fim }: Periodo): boolean {
  return (!inicio || dataValida(inicio)) && (!fim || dataValida(fim))
    && (!inicio || !fim || inicio <= fim)
}

export function filtrarPeriodo<T extends { data: string }>(registros: readonly T[], periodo: Periodo): T[] {
  if (!periodoValido(periodo)) return []
  return registros.filter(({ data }) => (!periodo.inicio || data >= periodo.inicio)
    && (!periodo.fim || data <= periodo.fim))
}
