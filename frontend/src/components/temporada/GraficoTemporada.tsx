import { useState } from 'react'
import { moeda } from '../../utils/financeiro'
import type { BarraComparativa } from '../../utils/temporada'

type GraficoTemporadaProps = {
  titulo: string
  barras: BarraComparativa[]
}

export default function GraficoTemporada({ titulo, barras }: GraficoTemporadaProps) {
  const [selecionada, setSelecionada] = useState<number | null>(null)
  const maximo = Math.max(
    ...barras.flatMap((b) => [b.atualCentavos, b.anteriorCentavos]),
    1,
  )
  const itemAtivo = selecionada !== null ? barras[selecionada] ?? null : null

  return (
    <section className="card min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-slate-900">{titulo}</h3>
        <div className="flex items-center gap-3 text-xs font-semibold text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#0e3252]" />
            Atual
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-300" />
            Ano anterior
          </span>
        </div>
      </div>

      <div className="mt-4 flex w-full items-end justify-between gap-2 overflow-x-auto pb-1">
        {barras.map((barra, idx) => {
          const hAtual = Math.max(
            barra.atualCentavos > 0 ? 10 : 3,
            Math.round((barra.atualCentavos / maximo) * 100),
          )
          const hAnt = Math.max(
            barra.anteriorCentavos > 0 ? 10 : 3,
            Math.round((barra.anteriorCentavos / maximo) * 100),
          )
          const ativa = selecionada === idx
          return (
            <button
              key={barra.rotulo}
              type="button"
              onClick={() => setSelecionada(ativa ? null : idx)}
              className={`flex min-w-[52px] flex-1 flex-col items-center justify-end gap-1.5 rounded-xl p-1.5 transition ${
                ativa ? 'bg-teal-50 ring-1 ring-teal-300' : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex h-28 w-full items-end justify-center gap-1.5">
                <div
                  className="w-3 rounded-t-md bg-slate-300 transition-all"
                  style={{ height: `${hAnt}%` }}
                />
                <div
                  className="w-3 rounded-t-md bg-[#0e3252] transition-all"
                  style={{ height: `${hAtual}%` }}
                />
              </div>
              <span className="text-xs font-bold text-slate-600">{barra.rotulo}</span>
            </button>
          )
        })}
      </div>

      <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
        {itemAtivo ? (
          <>
            <strong>{itemAtivo.rotulo}:</strong> Atual{' '}
            <strong className="tabular text-[#0a2239]">{moeda(itemAtivo.atualCentavos)}</strong> ·
            Ano anterior{' '}
            <strong className="tabular text-slate-700">{moeda(itemAtivo.anteriorCentavos)}</strong>
            {itemAtivo.anteriorCentavos > 0 && itemAtivo.atualCentavos > 0 && (
              <>
                {' '}
                (
                <strong>
                  {itemAtivo.atualCentavos >= itemAtivo.anteriorCentavos ? '+' : ''}
                  {Math.round(
                    ((itemAtivo.atualCentavos - itemAtivo.anteriorCentavos) /
                      itemAtivo.anteriorCentavos) *
                      100,
                  )}
                  %
                </strong>
                )
              </>
            )}
          </>
        ) : (
          'Toque em uma coluna para comparar os valores exatos.'
        )}
      </p>
    </section>
  )
}
