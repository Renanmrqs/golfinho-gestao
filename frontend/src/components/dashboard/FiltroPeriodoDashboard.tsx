import type { Periodo } from '../../utils/periodo'
import { periodoRapido } from '../../utils/periodo'
import { hojeBrasil } from '../../utils/contas'

type FiltroPeriodoDashboardProps = {
  periodo: Periodo
  valido: boolean
  onAlterar: (periodo: Periodo) => void
}

export default function FiltroPeriodoDashboard({ periodo, valido, onAlterar }: FiltroPeriodoDashboardProps) {
  return (
    <section className="card mt-7" aria-labelledby="periodo-dashboard">
      <h2 id="periodo-dashboard">Período da visão geral</h2>
      <p className="mt-2 text-sm text-muted">
        O mesmo período é aplicado ao faturamento, às despesas e às listas abaixo.
        Sem datas, são considerados todos os registros.
      </p>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Atalhos de período">
        <button type="button" className="secondary-button"
          onClick={() => onAlterar(periodoRapido('hoje', hojeBrasil()))}>Hoje</button>
        <button type="button" className="secondary-button"
          onClick={() => onAlterar(periodoRapido('mes-atual', hojeBrasil()))}>Este mês até hoje</button>
        <button type="button" className="secondary-button"
          onClick={() => onAlterar(periodoRapido('mes-anterior', hojeBrasil()))}>Mês anterior</button>
      </div>
      <div className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <div>
          <label htmlFor="dashboard-inicio">De</label>
          <input id="dashboard-inicio" type="date" className="form-input" value={periodo.inicio}
            onChange={(event) => onAlterar({ ...periodo, inicio: event.target.value })} />
        </div>
        <div>
          <label htmlFor="dashboard-fim">Até</label>
          <input id="dashboard-fim" type="date" className="form-input" value={periodo.fim}
            onChange={(event) => onAlterar({ ...periodo, fim: event.target.value })} />
        </div>
        <button type="button" className="secondary-button" onClick={() => onAlterar({ inicio: '', fim: '' })}>
          Limpar filtros
        </button>
      </div>
      {!valido && <p role="alert" className="mt-4 text-red-700">Informe um período válido, com início anterior ou igual ao fim.</p>}
    </section>
  )
}
