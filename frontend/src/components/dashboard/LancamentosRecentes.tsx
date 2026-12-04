import type { Fechamento } from '../../types/fechamentos'
import type { Despesa } from '../../types/despesas'
import { moeda } from '../../utils/financeiro'

type LancamentosRecentesProps = {
  fechamentos: Fechamento[] | null
  despesas: Despesa[] | null
  valoresOcultos?: boolean
  onVisualizarFechamento: (fechamento: Fechamento) => void
  onEditarFechamento: (fechamento: Fechamento) => void
  onOpenDespesas: () => void
}

export default function LancamentosRecentes({
  fechamentos,
  despesas,
  valoresOcultos = false,
  onVisualizarFechamento,
  onEditarFechamento,
  onOpenDespesas,
}: LancamentosRecentesProps) {
  const mostrarDespesas = despesas === null || despesas.length > 0
  const mask = (valorCentavos: number) => (valoresOcultos ? 'R$ •••••' : moeda(valorCentavos))

  return (
    <div className={`-mx-5 divide-y divide-slate-200/80 bg-white sm:-mx-9 lg:mx-0 lg:mt-4 lg:grid lg:gap-4 lg:divide-y-0 lg:bg-transparent ${mostrarDespesas ? 'xl:grid-cols-2' : ''}`}>
      <section className="min-w-0 px-5 py-5 sm:px-9 lg:rounded-2xl lg:border lg:border-slate-200/90 lg:bg-white lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2>Últimos fechamentos</h2>
          <span className="text-xs font-semibold text-muted">Toque no dia para ver</span>
        </div>
        {fechamentos === null ? (
          <p className="mt-4 text-muted">Fechamentos indisponíveis.</p>
        ) : fechamentos.length === 0 ? (
          <p className="mt-4 text-muted">Nenhum fechamento neste período.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {fechamentos.slice(0, 5).map((registro) => {
              const dataBr = registro.data.split('-').reverse().join('/')
              const total = registro.dinheiroCentavos + registro.pixCentavos + registro.cartaoCentavos
              return (
                <li key={registro.id} className="flex items-center justify-between gap-2 py-3">
                  <button
                    type="button"
                    className="-mx-2 flex min-w-0 flex-1 items-center justify-between gap-2.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-slate-50"
                    onClick={() => onVisualizarFechamento(registro)}
                    aria-label={`Ver comprovante do fechamento de ${dataBr}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-slate-900">{dataBr}</p>
                        {registro.apenasTotal && <span className="soft-badge">Caderno</span>}
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        Toque para abrir o card
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <strong className="tabular text-base font-extrabold text-slate-900">
                        {mask(total)}
                      </strong>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                        Zap ↗
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="shrink-0 rounded-lg px-2 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-navy"
                    onClick={() => onEditarFechamento(registro)}
                    aria-label={`Editar fechamento de ${dataBr}`}
                  >
                    Editar
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {mostrarDespesas && (
        <section className="min-w-0 px-5 py-5 sm:px-9 lg:rounded-2xl lg:border lg:border-slate-200/90 lg:bg-white lg:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2>Últimas despesas</h2>
            <button type="button" className="text-xs font-bold text-ocean hover:underline" onClick={onOpenDespesas}>
              Gerenciar despesas →
            </button>
          </div>
          {despesas === null ? (
            <p className="mt-4 text-muted">Despesas indisponíveis.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {despesas.slice(0, 5).map((registro) => (
                <li key={registro.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0 flex-1 basis-40">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words">{registro.descricao}</h3>
                      {registro.origemContaId && (
                        <span className="soft-badge">Conta paga</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-medium text-muted">
                      {registro.data.split('-').reverse().join('/')}
                    </p>
                  </div>
                  <strong className="tabular text-base font-extrabold text-amber-800">
                    {mask(registro.valorCentavos)}
                  </strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
