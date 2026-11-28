import type { DadosFechamento } from '../types/fechamentos'
import type { DadosDespesa } from '../types/despesas'
import type { ContaPagar } from '../types/contas'
import { situacaoConta } from './contas'
import { somarCentavos } from './financeiro'

export type ResumoDashboard = {
  faturamentoCentavos: number | null
  despesasCentavos: number | null
  diferencaCentavos: number | null
}

export type ResumoMeiosPagamento = {
  dinheiroCentavos: number
  pixCentavos: number
  cartaoCentavos: number
  totalCentavos: number
}

export type ResumoAlertaContas = {
  vencidasQuantidade: number
  vencidasCentavos: number | null
  vencemHojeQuantidade: number
  vencemHojeCentavos: number | null
}

// null significa que a fonte falhou ou a soma ultrapassou o limite seguro; não equivale a zero.
export function resumirDashboard(
  fechamentos: readonly DadosFechamento[] | null,
  despesas: readonly Pick<DadosDespesa, 'valorCentavos'>[] | null,
): ResumoDashboard {
  const faturamentoCentavos = fechamentos === null ? null : somarCentavos(fechamentos.flatMap(
    (registro) => [registro.dinheiroCentavos, registro.pixCentavos, registro.cartaoCentavos]
  ))
  const despesasCentavos = despesas === null ? null : somarCentavos(despesas.map((registro) => registro.valorCentavos))
  const diferencaCentavos = faturamentoCentavos === null || despesasCentavos === null
    ? null : faturamentoCentavos - despesasCentavos
  return { faturamentoCentavos, despesasCentavos, diferencaCentavos }
}

export function resumirMeiosPagamento(
  fechamentos: readonly DadosFechamento[] | null,
): ResumoMeiosPagamento | null {
  if (fechamentos === null) return null
  const detalhados = fechamentos.filter((item) => !item.apenasTotal)
  const dinheiroCentavos = somarCentavos(detalhados.map((item) => item.dinheiroCentavos))
  const pixCentavos = somarCentavos(detalhados.map((item) => item.pixCentavos))
  const cartaoCentavos = somarCentavos(detalhados.map((item) => item.cartaoCentavos))
  if (dinheiroCentavos === null || pixCentavos === null || cartaoCentavos === null) return null
  const totalCentavos = somarCentavos([dinheiroCentavos, pixCentavos, cartaoCentavos])
  if (totalCentavos === null) return null
  return { dinheiroCentavos, pixCentavos, cartaoCentavos, totalCentavos }
}

export function resumirAlertaContas(
  contas: readonly Pick<ContaPagar, 'vencimento' | 'valorCentavos' | 'pagamento'>[] | null,
  hoje: string,
): ResumoAlertaContas | null {
  if (contas === null) return null
  const vencidas = contas.filter((conta) => situacaoConta(conta, hoje) === 'vencida')
  const vencemHoje = contas.filter(
    (conta) => !conta.pagamento && conta.vencimento === hoje,
  )
  return {
    vencidasQuantidade: vencidas.length,
    vencidasCentavos: somarCentavos(vencidas.map((item) => item.valorCentavos)),
    vencemHojeQuantidade: vencemHoje.length,
    vencemHojeCentavos: somarCentavos(vencemHoje.map((item) => item.valorCentavos)),
  }
}
