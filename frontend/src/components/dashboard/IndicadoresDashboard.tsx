import Icon from '../Icon'
import { moeda } from '../../utils/financeiro'
import type { ResumoDashboard } from '../../utils/resumoDashboard'

type IndicadoresDashboardProps = {
  resumo: ResumoDashboard
  carregando: boolean
  periodoValido: boolean
}

export default function IndicadoresDashboard({ resumo, carregando, periodoValido }: IndicadoresDashboardProps) {
  const cards = [
    { titulo: 'Faturamento registrado', valor: resumo.faturamentoCentavos, icone: 'fechamentos' as const,
      detalhe: 'Soma dos fechamentos no período selecionado' },
    { titulo: 'Despesas registradas', valor: resumo.despesasCentavos, icone: 'despesas' as const,
      detalhe: 'Soma das despesas no mesmo período' },
    { titulo: 'Faturamento − despesas registradas', valor: resumo.diferencaCentavos, icone: 'dashboard' as const,
      detalhe: 'Não representa lucro ou saldo de caixa' },
  ]

  return (
    <section className="mt-7" aria-labelledby="resumo" aria-live="polite">
      <div className="section-heading">
        <h2 id="resumo">Visão geral</h2>
        <span>Registros de demonstração</span>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <article className="card min-w-0" key={card.titulo}>
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3>{card.titulo}</h3>
              <span className="icon-tile"><Icon name={card.icone} /></span>
            </div>
            <p className={`mt-2 break-words text-2xl font-semibold ${card.valor !== null && card.valor < 0 ? 'text-red-700' : ''}`}>
              {carregando ? 'Carregando…' : !periodoValido ? '—' : card.valor === null ? 'Indisponível' : moeda(card.valor)}
            </p>
            <p className="mt-3 text-sm text-muted">{card.detalhe}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
