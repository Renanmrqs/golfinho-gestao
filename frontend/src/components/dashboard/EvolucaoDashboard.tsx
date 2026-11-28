import { useEffect, useState } from 'react'
import { moeda } from '../../utils/financeiro'
import type { SerieEvolucao } from '../../utils/evolucaoDashboard'

type EvolucaoDashboardProps = {
  evolucao: SerieEvolucao
  carregando: boolean
  periodoValido: boolean
  onSelecionarUltimos7Dias: () => void
}

function exibirRotuloEixo(indice: number, total: number): boolean {
  if (total <= 9) return true
  if (total <= 16) return indice % 2 === 0 || indice === total - 1
  if (indice === total - 1) return true
  if (indice >= total - 2) return false
  return indice % 5 === 0
}

function alturaPercentual(valor: number, maximo: number): string {
  if (valor <= 0 || maximo <= 0) return '0%'
  const pct = (valor / maximo) * 100
  return `${Math.max(pct, 4)}%`
}

export default function EvolucaoDashboard({
  evolucao,
  carregando,
  periodoValido,
  onSelecionarUltimos7Dias,
}: EvolucaoDashboardProps) {
  const indicePadrao = (() => {
    for (let i = evolucao.pontos.length - 1; i >= 0; i--) {
      if (evolucao.pontos[i].faturamentoCentavos > 0 || evolucao.pontos[i].despesasCentavos > 0) {
        return i
      }
    }
    return Math.max(0, evolucao.pontos.length - 1)
  })()

  const [indiceSelecionado, setIndiceSelecionado] = useState(indicePadrao)

  useEffect(() => {
    setIndiceSelecionado(indicePadrao)
  }, [indicePadrao, evolucao.modo, evolucao.pontos.length])

  if (carregando || !periodoValido || evolucao.modo === 'indisponivel') {
    return null
  }

  if (evolucao.modo === 'vazio') {
    return (
      <section className="card mt-6" aria-labelledby="titulo-evolucao">
        <div className="section-heading mb-2">
          <h2 id="titulo-evolucao">Evolução no período</h2>
          <span>Entradas vs. saídas</span>
        </div>
        <p className="text-sm text-muted">
          Ainda não há lançamentos neste período para montar o gráfico de evolução.
        </p>
      </section>
    )
  }

  if (evolucao.modo === 'unico-dia') {
    const unico = evolucao.pontos[0]
    const maior = Math.max(unico.faturamentoCentavos, unico.despesasCentavos, 1)
    return (
      <section className="card mt-6" aria-labelledby="titulo-evolucao">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="titulo-evolucao">Movimento de {unico.rotuloCompleto}</h2>
            <p className="mt-1 text-xs font-semibold text-muted">
              Comparação direta de entradas e saídas no dia selecionado
            </p>
          </div>
          <button
            type="button"
            className="secondary-button"
            onClick={onSelecionarUltimos7Dias}
          >
            Ver curva dos últimos 7 dias
          </button>
        </div>

        <div className="mt-5 space-y-3.5">
          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700">
              <span>Entradas registradas</span>
              <span className="tabular text-teal-800">{moeda(unico.faturamentoCentavos)}</span>
            </div>
            <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-teal-600 transition-all"
                style={{ width: unico.faturamentoCentavos > 0 ? `${Math.max((unico.faturamentoCentavos / maior) * 100, 3)}%` : '0%' }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700">
              <span>Saídas registradas</span>
              <span className="tabular text-amber-800">{moeda(unico.despesasCentavos)}</span>
            </div>
            <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-amber-500 transition-all"
                style={{ width: unico.despesasCentavos > 0 ? `${Math.max((unico.despesasCentavos / maior) * 100, 3)}%` : '0%' }}
              />
            </div>
          </div>
        </div>
      </section>
    )
  }

  const pontoAtivo = evolucao.pontos[indiceSelecionado] ?? evolucao.pontos[evolucao.pontos.length - 1]
  const metadeEscala = Math.round(evolucao.maximoCentavos / 2)

  return (
    <section className="card mt-6" aria-labelledby="titulo-evolucao">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="titulo-evolucao">Evolução no período</h2>
          <p className="mt-1 text-xs font-semibold text-muted">
            {evolucao.modo === 'diario'
              ? `Ritmo diário (${evolucao.pontos.length} dias) · toque em uma coluna para detalhar`
              : `Histórico mensal (${evolucao.pontos.length} ${evolucao.pontos.length === 1 ? 'mês' : 'meses'}) · toque em um mês para detalhar`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-teal-600" aria-hidden="true" />
            Entradas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-500" aria-hidden="true" />
            Saídas
          </span>
          {evolucao.picoFaturamento && (
            <span className="soft-badge tabular">
              Pico: {evolucao.picoFaturamento.rotuloCurto} ({moeda(evolucao.picoFaturamento.faturamentoCentavos)})
            </span>
          )}
        </div>
      </div>

      {pontoAtivo && (
        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/90 px-4 py-3 text-xs sm:text-sm"
          aria-live="polite"
        >
          <strong className="font-extrabold text-slate-900">{pontoAtivo.rotuloCompleto}</strong>
          <div className="tabular flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold">
            <span className="text-teal-800">
              Entradas: <strong>{moeda(pontoAtivo.faturamentoCentavos)}</strong>
            </span>
            <span className="text-amber-800">
              Saídas: <strong>{moeda(pontoAtivo.despesasCentavos)}</strong>
            </span>
            <span className={pontoAtivo.diferencaCentavos < 0 ? 'text-rose-700' : 'text-slate-900'}>
              Diferença:{' '}
              <strong>
                {pontoAtivo.diferencaCentavos > 0 ? '+' : ''}
                {moeda(pontoAtivo.diferencaCentavos)}
              </strong>
            </span>
          </div>
        </div>
      )}

      <div className="mt-5">
        <div className="relative h-48 sm:h-56">
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-6" aria-hidden="true">
            <div className="flex items-center gap-2 border-b border-dashed border-slate-200 pb-1">
              <span className="tabular text-[11px] font-semibold text-slate-400">
                {moeda(evolucao.maximoCentavos)}
              </span>
            </div>
            <div className="flex items-center gap-2 border-b border-dashed border-slate-200 pb-1">
              <span className="tabular text-[11px] font-semibold text-slate-400">
                {moeda(metadeEscala)}
              </span>
            </div>
            <div className="border-b border-slate-200" />
          </div>

          <div
            className="relative z-10 grid h-full items-end gap-0.5 pt-5 sm:gap-1.5"
            style={{ gridTemplateColumns: `repeat(${evolucao.pontos.length}, minmax(0, 1fr))` }}
            role="group"
            aria-label="Colunas de evolução por período"
          >
            {evolucao.pontos.map((ponto, indice) => {
              const ativo = indice === indiceSelecionado
              const mostrarTexto = exibirRotuloEixo(indice, evolucao.pontos.length)
              return (
                <button
                  key={ponto.chave}
                  type="button"
                  aria-pressed={ativo}
                  aria-label={`${ponto.rotuloCompleto}: entradas ${moeda(ponto.faturamentoCentavos)}, saídas ${moeda(ponto.despesasCentavos)}`}
                  onClick={() => setIndiceSelecionado(indice)}
                  onMouseEnter={() => setIndiceSelecionado(indice)}
                  className={`group flex h-full min-w-0 flex-col justify-end rounded-lg px-0.5 pt-1 transition-colors ${
                    ativo ? 'bg-sky-900/[0.06]' : 'hover:bg-slate-900/[0.03]'
                  }`}
                >
                  <div className="flex w-full flex-1 items-end justify-center gap-[2px] pb-0.5">
                    <span
                      className={`w-full max-w-[18px] rounded-t-sm transition-all ${
                        ativo ? 'bg-teal-600' : 'bg-teal-500/85 group-hover:bg-teal-600'
                      }`}
                      style={{ height: alturaPercentual(ponto.faturamentoCentavos, evolucao.maximoCentavos) }}
                    />
                    <span
                      className={`w-full max-w-[18px] rounded-t-sm transition-all ${
                        ativo ? 'bg-amber-500' : 'bg-amber-400/85 group-hover:bg-amber-500'
                      }`}
                      style={{ height: alturaPercentual(ponto.despesasCentavos, evolucao.maximoCentavos) }}
                    />
                  </div>
                  <span
                    className={`tabular mt-1.5 block h-4 w-full truncate text-center text-[10px] sm:text-[11px] ${
                      ativo ? 'font-extrabold text-slate-900' : 'font-medium text-slate-500'
                    }`}
                  >
                    {mostrarTexto || ativo ? ponto.rotuloCurto : ''}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
