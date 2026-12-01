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
  if (total <= 10) return true
  if (total <= 18) return indice % 2 === 0 || indice === total - 1
  if (indice === total - 1) return true
  if (indice >= total - 2) return false
  return indice % 4 === 0
}

function alturaPercentual(valor: number, maximo: number): string {
  if (valor <= 0 || maximo <= 0) return '0%'
  const pct = (valor / maximo) * 100
  return `${Math.max(pct, 4)}%`
}

function textoComparacaoMedia(valor: number, media: number): { texto: string; classe: string } | null {
  if (media <= 0) return null
  const diff = valor - media
  const pct = Math.round((Math.abs(diff) / media) * 100)
  if (pct < 1) {
    return { texto: 'na média do período', classe: 'text-slate-600' }
  }
  if (diff > 0) {
    return { texto: `+${pct}% acima da média`, classe: 'text-teal-700' }
  }
  return { texto: `${pct}% abaixo da média`, classe: 'text-amber-700' }
}

export default function EvolucaoDashboard({
  evolucao,
  carregando,
  periodoValido,
  onSelecionarUltimos7Dias,
}: EvolucaoDashboardProps) {
  const indicePadrao = Math.max(0, evolucao.pontos.length - 1)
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
          <h2 id="titulo-evolucao">Faturamento no período</h2>
          <span>Fechamentos registrados</span>
        </div>
        <p className="text-sm text-muted">
          Ainda não há fechamentos registrados neste período para montar o gráfico.
        </p>
      </section>
    )
  }

  if (evolucao.modo === 'unico-dia') {
    const unico = evolucao.pontos[0]
    return (
      <section className="card mt-6" aria-labelledby="titulo-evolucao">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="titulo-evolucao">Faturamento de {unico.rotuloCompleto}</h2>
            <p className="mt-1 text-xs font-semibold text-muted">
              Total registrado no fechamento do dia selecionado
            </p>
          </div>
          <button
            type="button"
            className="secondary-button"
            onClick={onSelecionarUltimos7Dias}
          >
            Ver últimos 7 dias
          </button>
        </div>

        <div className="mt-4 flex items-baseline justify-between rounded-xl border border-slate-200/80 bg-slate-50/90 px-4 py-3">
          <span className="text-sm font-semibold text-slate-700">Faturamento do dia</span>
          <strong className="tabular text-lg font-extrabold text-teal-800">
            {moeda(unico.faturamentoCentavos)}
          </strong>
        </div>
      </section>
    )
  }

  const pontoAtivo = evolucao.pontos[indiceSelecionado] ?? evolucao.pontos[evolucao.pontos.length - 1]
  const metadeEscala = Math.round(evolucao.maximoCentavos / 2)
  const posicaoMediaPct =
    evolucao.maximoCentavos > 0 && evolucao.mediaCentavos > 0
      ? Math.min(Math.max((evolucao.mediaCentavos / evolucao.maximoCentavos) * 100, 4), 96)
      : null
  const unidadeMedia = evolucao.modo === 'diario' ? 'dia' : 'mês'
  const unidadeContagem = evolucao.modo === 'diario'
    ? (evolucao.pontos.length === 1 ? 'dia com fechamento' : 'dias com fechamento')
    : (evolucao.pontos.length === 1 ? 'mês com fechamento' : 'meses com fechamento')
  const comparacaoMedia = pontoAtivo && evolucao.pontos.length > 1
    ? textoComparacaoMedia(pontoAtivo.faturamentoCentavos, evolucao.mediaCentavos)
    : null

  return (
    <section className="card mt-6" aria-labelledby="titulo-evolucao">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="titulo-evolucao">Faturamento no período</h2>
          <p className="mt-1 text-xs font-semibold text-muted">
            {evolucao.pontos.length} {unidadeContagem} · toque em uma coluna para detalhar
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold text-slate-700">
          {evolucao.mediaCentavos > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-sky-900 tabular">
              <span
                className="inline-block h-0 w-3 border-t-2 border-dashed border-sky-600"
                aria-hidden="true"
              />
              Média/{unidadeMedia}: {moeda(evolucao.mediaCentavos)}
            </span>
          )}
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
              Faturamento: <strong>{moeda(pontoAtivo.faturamentoCentavos)}</strong>
            </span>
            {comparacaoMedia && (
              <span className={comparacaoMedia.classe}>
                {comparacaoMedia.texto}
              </span>
            )}
          </div>
        </div>
      )}

      <div className="mt-5 flex items-stretch gap-2 sm:gap-3">
        {/* Eixo Y dedicado na esquerda para nunca sobrepor as barras */}
        <div
          className="tabular flex w-[70px] shrink-0 flex-col justify-between pb-6 pt-1 text-right text-[11px] font-semibold text-slate-400 sm:w-[82px]"
          aria-hidden="true"
        >
          <span>{moeda(evolucao.maximoCentavos)}</span>
          <span>{moeda(metadeEscala)}</span>
          <span>R$ 0</span>
        </div>

        {/* Área do gráfico */}
        <div className="relative h-48 min-w-0 flex-1 sm:h-56">
          {/* Linhas de grade horizontais */}
          <div
            className="pointer-events-none absolute inset-x-0 top-1 bottom-6 flex flex-col justify-between"
            aria-hidden="true"
          >
            <div className="border-t border-dashed border-slate-200" />
            <div className="border-t border-dashed border-slate-200" />
            <div className="border-t border-slate-200" />
          </div>

          {/* Linha de referência da média */}
          {posicaoMediaPct !== null && evolucao.pontos.length > 1 && (
            <div
              className="pointer-events-none absolute inset-x-0 z-20 border-t-2 border-dashed border-sky-600/70"
              style={{ bottom: `calc(1.5rem + (100% - 1.75rem) * ${posicaoMediaPct / 100})` }}
              aria-hidden="true"
            />
          )}

          {/* Colunas dos dias/meses com fechamento */}
          <div
            className="relative z-10 grid h-full items-end gap-1 pt-1 sm:gap-2"
            style={{ gridTemplateColumns: `repeat(${evolucao.pontos.length}, minmax(0, 1fr))` }}
            role="group"
            aria-label="Colunas de faturamento por período"
          >
            {evolucao.pontos.map((ponto, indice) => {
              const ativo = indice === indiceSelecionado
              const mostrarTexto = exibirRotuloEixo(indice, evolucao.pontos.length)
              return (
                <button
                  key={ponto.chave}
                  type="button"
                  aria-pressed={ativo}
                  aria-label={`${ponto.rotuloCompleto}: faturamento ${moeda(ponto.faturamentoCentavos)}`}
                  onClick={() => setIndiceSelecionado(indice)}
                  onMouseEnter={() => setIndiceSelecionado(indice)}
                  className={`group flex h-full min-w-0 flex-col justify-end rounded-lg px-0.5 transition-colors ${
                    ativo ? 'bg-sky-900/[0.06]' : 'hover:bg-slate-900/[0.03]'
                  }`}
                >
                  <div className="flex w-full flex-1 items-end justify-center pb-0.5">
                    <span
                      className={`w-full max-w-[36px] rounded-t-md transition-all ${
                        ativo ? 'bg-teal-600' : 'bg-teal-500/85 group-hover:bg-teal-600'
                      }`}
                      style={{ height: alturaPercentual(ponto.faturamentoCentavos, evolucao.maximoCentavos) }}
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
