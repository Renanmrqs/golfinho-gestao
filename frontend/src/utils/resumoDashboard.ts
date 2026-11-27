import type { DadosFechamento } from '../types/fechamentos'
import type { DadosDespesa } from '../types/despesas'
import { somarCentavos } from './financeiro'

export type ResumoDashboard = {
  faturamentoCentavos: number | null
  despesasCentavos: number | null
  diferencaCentavos: number | null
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
