import type { Fechamento } from '../../types/fechamentos'
import type { Despesa } from '../../types/despesas'
import { moeda } from '../../utils/financeiro'

type LancamentosRecentesProps = {
  fechamentos: Fechamento[] | null
  despesas: Despesa[] | null
  onEditarFechamento: (fechamento: Fechamento) => void
}

export default function LancamentosRecentes({ fechamentos, despesas, onEditarFechamento }: LancamentosRecentesProps) {
  return (
    <div className="mt-7 grid gap-5 xl:grid-cols-2">
      <section className="card min-w-0">
        <h2>Últimos fechamentos do período</h2>
        <p className="mt-2 text-sm text-muted">Até cinco registros mais recentes.</p>
        {fechamentos === null ? <p className="mt-4 text-muted">Fechamentos indisponíveis.</p>
          : fechamentos.length === 0 ? <p className="mt-4 text-muted">Nenhum fechamento neste período.</p>
          : (
            <ul className="mt-4 divide-y divide-slate-200">
              {fechamentos.slice(0, 5).map((registro) => (
                <li key={registro.data} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <span>{registro.data.split('-').reverse().join('/')}</span>
                  <strong>{moeda(registro.dinheiroCentavos + registro.pixCentavos + registro.cartaoCentavos)}</strong>
                  <button type="button" className="secondary-button" onClick={() => onEditarFechamento(registro)}
                    aria-label={`Editar fechamento de ${registro.data.split('-').reverse().join('/')}`}>
                    Editar
                  </button>
                </li>
              ))}
            </ul>
          )}
      </section>
      <section className="card min-w-0">
        <h2>Últimas despesas do período</h2>
        <p className="mt-2 text-sm text-muted">Até cinco registros mais recentes. Para corrigir, abra Despesas.</p>
        {despesas === null ? <p className="mt-4 text-muted">Despesas indisponíveis.</p>
          : despesas.length === 0 ? <p className="mt-4 text-muted">Nenhuma despesa neste período.</p>
          : (
            <ul className="mt-4 divide-y divide-slate-200">
              {despesas.slice(0, 5).map((registro) => (
                <li key={registro.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0 flex-1 basis-32">
                    <h3 className="break-words">{registro.descricao}</h3>
                    <p className="mt-1 text-sm text-muted">{registro.data.split('-').reverse().join('/')}</p>
                  </div>
                  <strong>{moeda(registro.valorCentavos)}</strong>
                </li>
              ))}
            </ul>
          )}
      </section>
    </div>
  )
}
