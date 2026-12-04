import { moeda } from '../../utils/financeiro'
import type { ComparativoDashboard } from '../../utils/evolucaoDashboard'
import type { ResumoDashboard, ResumoMeiosPagamento } from '../../utils/resumoDashboard'

type IndicadoresDashboardProps = {
  resumo: ResumoDashboard
  meiosPagamento: ResumoMeiosPagamento | null
  comparativo: ComparativoDashboard | null
  carregando: boolean
  periodoValido: boolean
  quantidadeDespesas: number
  valoresOcultos?: boolean
}

export default function IndicadoresDashboard({
  resumo,
  meiosPagamento,
  carregando,
  periodoValido,
  quantidadeDespesas,
  valoresOcultos = false,
}: IndicadoresDashboardProps) {
  const mostrarDespesas = !carregando && periodoValido && quantidadeDespesas > 0
  const mostrarDivisao =
    !carregando &&
    periodoValido &&
    meiosPagamento !== null &&
    meiosPagamento.totalCentavos > 0

  if (!mostrarDespesas && !mostrarDivisao) return null

  const mask = (valorCentavos: number | null) => {
    if (valorCentavos === null) return 'Indisponível'
    return valoresOcultos ? 'R$ •••••' : moeda(valorCentavos)
  }

  const negativo = resumo.diferencaCentavos !== null && resumo.diferencaCentavos < 0

  const canais = mostrarDivisao
    ? [
        { nome: 'Pix', valor: meiosPagamento.pixCentavos, corBarra: 'bg-teal-600', corPonto: 'bg-teal-600' },
        { nome: 'Cartão', valor: meiosPagamento.cartaoCentavos, corBarra: 'bg-sky-600', corPonto: 'bg-sky-600' },
        { nome: 'Dinheiro', valor: meiosPagamento.dinheiroCentavos, corBarra: 'bg-amber-500', corPonto: 'bg-amber-500' },
      ]
    : []

  return (
    <section
      className="-mx-5 divide-y divide-slate-100 border-b border-slate-200/80 bg-white sm:-mx-9 lg:mx-0 lg:mt-4 lg:rounded-2xl lg:border lg:shadow-xs"
      aria-label="Detalhamento do período"
      aria-live="polite"
    >
      {mostrarDespesas && (
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Despesas ({quantidadeDespesas})
            </p>
            <p className="tabular mt-0.5 text-lg font-extrabold text-amber-800">
              {mask(resumo.despesasCentavos)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Balanço simples
            </p>
            <p
              className={`tabular mt-0.5 text-lg font-extrabold ${
                negativo ? 'text-red-700' : 'text-teal-800'
              }`}
            >
              {mask(resumo.diferencaCentavos)}
            </p>
          </div>
        </div>
      )}

      {mostrarDivisao && (
        <div className="px-5 py-4">
          <p className="text-xs font-extrabold tracking-wider text-slate-400 uppercase">
            Como entrou
          </p>
          <div className="payment-bar mt-2.5" aria-hidden="true">
            {canais.map((canal) =>
              canal.valor > 0 ? (
                <div
                  key={canal.nome}
                  className={canal.corBarra}
                  style={{ width: `${(canal.valor / meiosPagamento.totalCentavos) * 100}%` }}
                />
              ) : null,
            )}
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
            {canais.map((canal) => (
              <div key={canal.nome} className="min-w-0">
                <dt className="flex items-center gap-1.5 font-semibold text-slate-600">
                  <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${canal.corPonto}`} />
                  {canal.nome}
                </dt>
                <dd className="tabular mt-0.5 truncate font-bold text-slate-900">
                  {mask(canal.valor)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  )
}
