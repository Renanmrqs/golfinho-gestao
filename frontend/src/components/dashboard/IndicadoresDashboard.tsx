import Icon from '../Icon'
import { moeda } from '../../utils/financeiro'
import type { ResumoDashboard, ResumoMeiosPagamento } from '../../utils/resumoDashboard'

type IndicadoresDashboardProps = {
  resumo: ResumoDashboard
  meiosPagamento: ResumoMeiosPagamento | null
  carregando: boolean
  periodoValido: boolean
  quantidadeFechamentos: number
  quantidadeDespesas: number
}

function textoValor(valor: number | null, carregando: boolean, periodoValido: boolean): string {
  if (carregando) return 'Carregando…'
  if (!periodoValido) return '—'
  if (valor === null) return 'Indisponível'
  return moeda(valor)
}

export default function IndicadoresDashboard({
  resumo,
  meiosPagamento,
  carregando,
  periodoValido,
  quantidadeFechamentos,
  quantidadeDespesas,
}: IndicadoresDashboardProps) {
  const negativo = resumo.diferencaCentavos !== null && resumo.diferencaCentavos < 0
  const mostrarDivisao =
    !carregando &&
    periodoValido &&
    meiosPagamento !== null &&
    meiosPagamento.totalCentavos > 0

  const canais = mostrarDivisao
    ? [
        { nome: 'Pix', valor: meiosPagamento.pixCentavos, corBarra: 'bg-cyan-500', corPonto: 'bg-cyan-500' },
        { nome: 'Cartão', valor: meiosPagamento.cartaoCentavos, corBarra: 'bg-sky-800', corPonto: 'bg-sky-800' },
        { nome: 'Dinheiro', valor: meiosPagamento.dinheiroCentavos, corBarra: 'bg-emerald-500', corPonto: 'bg-emerald-500' },
      ]
    : []

  return (
    <section className="mt-6" aria-labelledby="resumo" aria-live="polite">
      <div className="section-heading">
        <h2 id="resumo">Visão geral do período</h2>
        <span>Valores sincronizados com a conta da peixaria</span>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <article className="card kpi-entrada min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">Entradas</p>
              <h3 className="mt-0.5">Faturamento registrado</h3>
            </div>
            <span className="icon-tile icon-tile-entrada"><Icon name="fechamentos" /></span>
          </div>
          <p className="tabular mt-2 break-words text-3xl font-extrabold tracking-tight text-slate-900">
            {textoValor(resumo.faturamentoCentavos, carregando, periodoValido)}
          </p>
          <p className="mt-2 text-sm text-muted">
            {!carregando && periodoValido && resumo.faturamentoCentavos !== null
              ? `${quantidadeFechamentos} ${quantidadeFechamentos === 1 ? 'fechamento considerado' : 'fechamentos considerados'}`
              : 'Soma dos fechamentos no período selecionado'}
          </p>

          {mostrarDivisao && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="payment-bar" aria-hidden="true">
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
                    <dd className="tabular mt-0.5 truncate font-bold text-slate-900">{moeda(canal.valor)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </article>

        <article className="card kpi-saida min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wider text-amber-700 uppercase">Saídas</p>
              <h3 className="mt-0.5">Despesas registradas</h3>
            </div>
            <span className="icon-tile icon-tile-saida"><Icon name="despesas" /></span>
          </div>
          <p className="tabular mt-2 break-words text-3xl font-extrabold tracking-tight text-slate-900">
            {textoValor(resumo.despesasCentavos, carregando, periodoValido)}
          </p>
          <p className="mt-2 text-sm text-muted">
            {!carregando && periodoValido && resumo.despesasCentavos !== null
              ? `${quantidadeDespesas} ${quantidadeDespesas === 1 ? 'lançamento (inclui contas pagas)' : 'lançamentos (inclui contas pagas)'}`
              : 'Soma das despesas e contas baixadas no período'}
          </p>
        </article>

        <article
          className={`card min-w-0 ${negativo ? 'kpi-resultado-negativo' : 'kpi-resultado-positivo'}`}
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wider text-teal-200 uppercase">Balanço simples</p>
              <h3 className="mt-0.5">Faturamento − despesas</h3>
            </div>
            <span className="icon-tile icon-tile-resultado"><Icon name="dashboard" /></span>
          </div>
          <p className="tabular mt-2 break-words text-3xl font-extrabold tracking-tight text-white">
            {textoValor(resumo.diferencaCentavos, carregando, periodoValido)}
          </p>
          <p className="mt-3 text-sm text-slate-200/90">
            Diferença operacional do período. Não representa lucro contábil nem saldo em caixa.
          </p>
        </article>
      </div>
    </section>
  )
}
