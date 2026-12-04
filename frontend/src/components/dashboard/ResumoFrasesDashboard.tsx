import { useState } from 'react'
import EvolucaoDashboard from './EvolucaoDashboard'
import type { SerieEvolucao } from '../../utils/evolucaoDashboard'
import { moeda } from '../../utils/financeiro'
import type { ResumoMeiosPagamento } from '../../utils/resumoDashboard'

type ResumoFrasesDashboardProps = {
  evolucao: SerieEvolucao
  meiosPagamento: ResumoMeiosPagamento | null
  carregando: boolean
  periodoValido: boolean
  valoresOcultos: boolean
  onSelecionarUltimos7Dias: () => void
}

export default function ResumoFrasesDashboard({
  evolucao,
  meiosPagamento,
  carregando,
  periodoValido,
  valoresOcultos,
  onSelecionarUltimos7Dias,
}: ResumoFrasesDashboardProps) {
  const [graficoAberto, setGraficoAberto] = useState(false)

  if (carregando || !periodoValido || evolucao.modo === 'vazio' || evolucao.modo === 'indisponivel') {
    return null
  }

  const mask = (valorCentavos: number) => (valoresOcultos ? 'R$ •••••' : moeda(valorCentavos))

  const canalLider =
    meiosPagamento && meiosPagamento.totalCentavos > 0
      ? [
          { nome: 'Pix', valor: meiosPagamento.pixCentavos },
          { nome: 'Cartão', valor: meiosPagamento.cartaoCentavos },
          { nome: 'Dinheiro', valor: meiosPagamento.dinheiroCentavos },
        ].sort((a, b) => b.valor - a.valor)[0]
      : null

  const percentualLider =
    canalLider && meiosPagamento && meiosPagamento.totalCentavos > 0
      ? Math.round((canalLider.valor / meiosPagamento.totalCentavos) * 100)
      : null

  return (
    <section
      className="-mx-5 border-b border-slate-200/80 bg-white px-5 py-4 sm:-mx-9 sm:px-9 lg:mx-0 lg:mt-4 lg:rounded-2xl lg:border lg:px-5 lg:shadow-xs"
      aria-label="Resumo em frases"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-extrabold tracking-wider text-slate-400 uppercase">
          Resumo rápido
        </p>
        <button
          type="button"
          className="no-print text-xs font-bold text-sky-700 hover:underline"
          aria-expanded={graficoAberto}
          onClick={() => setGraficoAberto((atual) => !atual)}
        >
          {graficoAberto ? 'Ocultar gráfico' : 'Ver gráfico'}
        </button>
      </div>

      <div className="mt-2.5 rounded-xl bg-slate-50 px-3.5 py-3 text-sm leading-relaxed text-slate-700">
        {evolucao.modo === 'unico-dia' ? (
          <>
            <p>
              • Faturamento do dia:{' '}
              <strong className="tabular text-slate-900">
                {mask(evolucao.pontos[0]?.faturamentoCentavos ?? 0)}
              </strong>
              .
            </p>
            {canalLider && percentualLider !== null && canalLider.valor > 0 && (
              <p className="mt-1">
                • Principal meio de entrada:{' '}
                <strong className="text-slate-900">
                  {canalLider.nome} ({percentualLider}%)
                </strong>
                .
              </p>
            )}
          </>
        ) : (
          <>
            <p>
              • Média de{' '}
              <strong className="tabular text-slate-900">{mask(evolucao.mediaCentavos)}</strong>{' '}
              {evolucao.modo === 'mensal' ? 'por mês com movimento.' : 'por dia lançado.'}
            </p>
            {evolucao.picoFaturamento && (
              <p className="mt-1">
                • {evolucao.modo === 'mensal' ? 'Melhor mês' : 'Melhor dia'}:{' '}
                <strong className="text-slate-900">{evolucao.picoFaturamento.rotuloCompleto}</strong>{' '}
                com{' '}
                <strong className="tabular text-slate-900">
                  {mask(evolucao.picoFaturamento.faturamentoCentavos)}
                </strong>
                .
              </p>
            )}
          </>
        )}
      </div>

      {graficoAberto && (
        <div className="mt-3">
          <EvolucaoDashboard
            evolucao={evolucao}
            carregando={carregando}
            periodoValido={periodoValido}
            onSelecionarUltimos7Dias={onSelecionarUltimos7Dias}
          />
        </div>
      )}
    </section>
  )
}
