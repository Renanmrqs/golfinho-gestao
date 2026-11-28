import type { Periodo } from '../../utils/periodo'
import { periodoRapido } from '../../utils/periodo'
import { hojeBrasil } from '../../utils/contas'

type FiltroPeriodoDashboardProps = {
  periodo: Periodo
  valido: boolean
  onAlterar: (periodo: Periodo) => void
}

function mesmoPeriodo(a: Periodo, b: Periodo): boolean {
  return a.inicio === b.inicio && a.fim === b.fim
}

export default function FiltroPeriodoDashboard({ periodo, valido, onAlterar }: FiltroPeriodoDashboardProps) {
  const hoje = hojeBrasil()
  const atalhoHoje = periodoRapido('hoje', hoje)
  const atalhoUltimos7 = periodoRapido('ultimos-7-dias', hoje)
  const atalhoMesAtual = periodoRapido('mes-atual', hoje)
  const atalhoMesAnterior = periodoRapido('mes-anterior', hoje)
  const semFiltro = periodo.inicio === '' && periodo.fim === ''

  return (
    <section className="card mt-6" aria-labelledby="periodo-dashboard">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="periodo-dashboard">Período consultado</h2>
        <span className="text-xs font-semibold text-muted">
          {semFiltro
            ? 'Exibindo todo o histórico'
            : `Filtro ativo: ${periodo.inicio ? periodo.inicio.split('-').reverse().join('/') : 'início'} até ${periodo.fim ? periodo.fim.split('-').reverse().join('/') : 'hoje'}`}
        </span>
      </div>
      <div className="no-print mt-4 flex flex-wrap gap-2.5" role="group" aria-label="Atalhos de período">
        <button
          type="button"
          className={`secondary-button ${mesmoPeriodo(periodo, atalhoHoje) ? 'active-filter' : ''}`}
          aria-pressed={mesmoPeriodo(periodo, atalhoHoje)}
          onClick={() => onAlterar(atalhoHoje)}
        >
          Hoje
        </button>
        <button
          type="button"
          className={`secondary-button ${mesmoPeriodo(periodo, atalhoUltimos7) ? 'active-filter' : ''}`}
          aria-pressed={mesmoPeriodo(periodo, atalhoUltimos7)}
          onClick={() => onAlterar(atalhoUltimos7)}
        >
          Últimos 7 dias
        </button>
        <button
          type="button"
          className={`secondary-button ${mesmoPeriodo(periodo, atalhoMesAtual) ? 'active-filter' : ''}`}
          aria-pressed={mesmoPeriodo(periodo, atalhoMesAtual)}
          onClick={() => onAlterar(atalhoMesAtual)}
        >
          Este mês até hoje
        </button>
        <button
          type="button"
          className={`secondary-button ${mesmoPeriodo(periodo, atalhoMesAnterior) ? 'active-filter' : ''}`}
          aria-pressed={mesmoPeriodo(periodo, atalhoMesAnterior)}
          onClick={() => onAlterar(atalhoMesAnterior)}
        >
          Mês anterior
        </button>
        <button
          type="button"
          className={`secondary-button ${semFiltro ? 'active-filter' : ''}`}
          aria-pressed={semFiltro}
          onClick={() => onAlterar({ inicio: '', fim: '' })}
        >
          Todo o histórico
        </button>
      </div>
      <div className="no-print mt-4 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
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
