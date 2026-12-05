import Icon from '../Icon'
import { moeda } from '../../utils/financeiro'
import type { RecorteTemporada, ResumoTemporada } from '../../utils/temporada'

const OPCOES_RECORTE: { id: RecorteTemporada; rotulo: string }[] = [
  { id: 'dez', rotulo: 'Dezembro' },
  { id: 'temporada', rotulo: 'Temporada (Dez–Mar)' },
  { id: 'jan', rotulo: 'Janeiro' },
  { id: 'fev', rotulo: 'Fevereiro' },
  { id: 'mar', rotulo: 'Março' },
]

type CabecalhoTemporadaProps = {
  resumo: ResumoTemporada
  onSelecionarRecorte: (recorte: RecorteTemporada) => void
  onAbrirMenu?: () => void
}

export default function CabecalhoTemporada({
  resumo,
  onSelecionarRecorte,
  onAbrirMenu,
}: CabecalhoTemporadaProps) {
  const variacaoPositiva = (resumo.variacaoJustaPct ?? 0) >= 0
  const faltaMeta = Math.max(0, resumo.metaAnteriorFechadoCentavos - resumo.totalAtualCentavos)
  const larguraBarra = Math.min(100, resumo.progressoMetaPct ?? 0)

  return (
    <section className="-mx-5 overflow-hidden border-b border-slate-200/90 bg-gradient-to-br from-[#0a2239] via-[#0e3252] to-[#134e6f] px-5 pt-5 pb-6 text-white shadow-sm sm:-mx-9 sm:px-7 lg:mx-0 lg:rounded-3xl lg:border">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-wider text-teal-200 uppercase">
            Análise de Temporada · Vendas
          </p>
          <h2 className="mt-1 text-xl font-extrabold text-white">{resumo.titulo}</h2>
          <p className="mt-1 text-xs text-slate-300">{resumo.subtitulo}</p>
        </div>
        {onAbrirMenu && (
          <button
            type="button"
            onClick={onAbrirMenu}
            className="no-print flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/20 lg:hidden"
            aria-label="Abrir menu"
            title="Menu"
          >
            <Icon name="menu" className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
        {OPCOES_RECORTE.map((opcao) => {
          const ativo = resumo.recorte === opcao.id
          return (
            <button
              key={opcao.id}
              type="button"
              onClick={() => onSelecionarRecorte(opcao.id)}
              className={
                ativo
                  ? 'whitespace-nowrap rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#0a2239]'
                  : 'whitespace-nowrap rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25'
              }
            >
              {opcao.rotulo}
            </button>
          )
        })}
      </div>

      <div className="mt-5">
        <p className="text-xs font-medium text-slate-300">
          {resumo.emAndamento ? 'Faturamento até hoje' : 'Faturamento no período'}
        </p>
        <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
          <strong className="tabular text-3xl font-extrabold tracking-tight text-white">
            {moeda(resumo.totalAtualCentavos)}
          </strong>
          {resumo.variacaoJustaPct !== null && (
            <span
              className={`tabular rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                variacaoPositiva
                  ? 'bg-emerald-400/20 text-emerald-200'
                  : 'bg-amber-400/20 text-amber-200'
              }`}
            >
              {variacaoPositiva ? '↗ +' : '↘ '}
              {resumo.variacaoJustaPct.toFixed(1).replace('.', ',')}% vs ano anterior
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-slate-300">
          {resumo.totalAnteriorJustoCentavos > 0 ? (
            <>
              No mesmo trecho do ano anterior:{' '}
              <strong className="tabular text-white">
                {moeda(resumo.totalAnteriorJustoCentavos)}
              </strong>
            </>
          ) : (
            'Ainda sem fechamentos na mesma data do ano anterior para comparar.'
          )}
        </p>
      </div>

      {resumo.metaAnteriorFechadoCentavos > 0 && (
        <div className="mt-4 rounded-2xl bg-white/10 p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-teal-100">Meta: superar ano anterior fechado</span>
            <strong className="tabular text-white">{resumo.progressoMetaPct ?? 0}%</strong>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-teal-300 transition-all duration-300"
              style={{ width: `${larguraBarra}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-300">
            {faltaMeta > 0 ? (
              <>
                Faltam <strong className="tabular text-white">{moeda(faltaMeta)}</strong> para
                superar o total anterior ({moeda(resumo.metaAnteriorFechadoCentavos)}).
              </>
            ) : (
              <>
                Meta batida! Total anterior era{' '}
                <strong className="tabular text-white">
                  {moeda(resumo.metaAnteriorFechadoCentavos)}
                </strong>
                .
              </>
            )}
          </p>
        </div>
      )}
    </section>
  )
}
