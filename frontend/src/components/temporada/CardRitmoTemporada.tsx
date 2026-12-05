import { moeda } from '../../utils/financeiro'
import type { ResumoTemporada } from '../../utils/temporada'

type CardRitmoTemporadaProps = {
  resumo: ResumoTemporada
}

export default function CardRitmoTemporada({ resumo }: CardRitmoTemporadaProps) {
  const { fimDeSemana } = resumo
  const acima = (resumo.projecaoVariacaoPct ?? 0) >= 0

  return (
    <section className="card border-teal-200/90 bg-gradient-to-br from-white to-teal-50/50">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-extrabold tracking-wider text-teal-800 uppercase">
          Ritmo atual (projeção)
        </p>
        {resumo.projecaoVariacaoPct !== null && (
          <span
            className={`tabular rounded-full px-2.5 py-0.5 text-xs font-bold ${
              acima ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {acima ? 'Acima do ano anterior' : 'Abaixo do ano anterior'}
          </span>
        )}
      </div>

      {resumo.projecaoCentavos !== null && resumo.mediaDiariaAtualCentavos !== null ? (
        <>
          <p className="mt-2 text-sm leading-relaxed text-slate-800">
            Média de{' '}
            <strong className="tabular text-[#0a2239]">
              {moeda(resumo.mediaDiariaAtualCentavos)}/dia
            </strong>
            {resumo.mediaDiariaAnteriorCentavos !== null && (
              <> (contra {moeda(resumo.mediaDiariaAnteriorCentavos)}/dia no mesmo trecho anterior)</>
            )}
            . Se mantiver essa toada, o período caminha para fechar em torno de{' '}
            <strong className="tabular text-teal-900">{moeda(resumo.projecaoCentavos)}</strong>
            {resumo.projecaoVariacaoPct !== null && (
              <>
                {' '}
                (
                <strong className={acima ? 'text-emerald-700' : 'text-amber-800'}>
                  {acima ? '+' : ''}
                  {resumo.projecaoVariacaoPct.toFixed(1).replace('.', ',')}%
                </strong>
                )
              </>
            )}
            .
          </p>
          <p className="mt-1.5 text-xs text-muted">
            Estimativa simples pela média diária atual — serve como termômetro, não garantia.
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm text-muted">
          {resumo.emAndamento
            ? 'A projeção de ritmo aparece automaticamente assim que houver pelo menos 3 dias fechados no período.'
            : resumo.mediaDiariaAtualCentavos !== null
              ? `Média registrada no período: ${moeda(resumo.mediaDiariaAtualCentavos)} por dia aberto.`
              : 'Sem fechamentos neste período ainda.'}
        </p>
      )}

      {(fimDeSemana.mediaFdsAtual > 0 ||
        fimDeSemana.mediaFdsAnterior > 0 ||
        fimDeSemana.mediaUteisAtual > 0 ||
        fimDeSemana.mediaUteisAnterior > 0) && (
        <div className="mt-4 grid gap-2.5 border-t border-teal-200/70 pt-3.5 sm:grid-cols-2">
          <div className="rounded-xl bg-white/90 p-3 border border-slate-200/80">
            <p className="text-xs font-bold text-slate-500 uppercase">Fins de semana (Sáb/Dom)</p>
            <p className="mt-1 tabular text-base font-extrabold text-slate-900">
              {fimDeSemana.mediaFdsAtual > 0 ? `${moeda(fimDeSemana.mediaFdsAtual)}/dia` : '—'}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              Ano anterior:{' '}
              <strong className="tabular text-slate-700">
                {fimDeSemana.mediaFdsAnterior > 0 ? `${moeda(fimDeSemana.mediaFdsAnterior)}/dia` : 'sem dados'}
              </strong>
            </p>
          </div>
          <div className="rounded-xl bg-white/90 p-3 border border-slate-200/80">
            <p className="text-xs font-bold text-slate-500 uppercase">Dias úteis (Seg–Sex)</p>
            <p className="mt-1 tabular text-base font-extrabold text-slate-900">
              {fimDeSemana.mediaUteisAtual > 0 ? `${moeda(fimDeSemana.mediaUteisAtual)}/dia` : '—'}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              Ano anterior:{' '}
              <strong className="tabular text-slate-700">
                {fimDeSemana.mediaUteisAnterior > 0
                  ? `${moeda(fimDeSemana.mediaUteisAnterior)}/dia`
                  : 'sem dados'}
              </strong>
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
