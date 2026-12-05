import { useState } from 'react'
import { analisarTemporadaIa, type AnaliseTemporadaIa } from '../../services/leitorFotoApi'
import type { ResumoTemporada } from '../../utils/temporada'

type CardAnaliseIaTemporadaProps = {
  resumo: ResumoTemporada
}

export default function CardAnaliseIaTemporada({ resumo }: CardAnaliseIaTemporadaProps) {
  const [contextoGeral, setContextoGeral] = useState('')
  const [mostrarContexto, setMostrarContexto] = useState(false)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [analise, setAnalise] = useState<AnaliseTemporadaIa | null>(null)

  async function gerarAnalise() {
    if (carregando) return
    setErro('')
    setCarregando(true)
    try {
      const resultado = await analisarTemporadaIa({
        titulo: resumo.titulo,
        subtitulo: resumo.subtitulo,
        totalAtualCentavos: resumo.totalAtualCentavos,
        diasAtual: resumo.diasAtual,
        totalAnteriorJustoCentavos: resumo.totalAnteriorJustoCentavos,
        metaAnteriorFechadoCentavos: resumo.metaAnteriorFechadoCentavos,
        variacaoJustaPct: resumo.variacaoJustaPct,
        projecaoCentavos: resumo.projecaoCentavos,
        mediaFdsAtualCentavos: resumo.fimDeSemana.mediaFdsAtual,
        mediaFdsAnteriorCentavos: resumo.fimDeSemana.mediaFdsAnterior,
        mediaUteisAtualCentavos: resumo.fimDeSemana.mediaUteisAtual,
        mediaUteisAnteriorCentavos: resumo.fimDeSemana.mediaUteisAnterior,
        notasDias: resumo.notasPeriodoAtual,
        contextoGeral,
      })
      setAnalise(resultado)
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : 'Não foi possível gerar a análise com IA.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <section className="card">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-slate-900">Resumo executivo</h3>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
          Automático
        </span>
      </div>

      <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-700">
        {resumo.insightsAutomaticos.map((frase) => (
          <li key={frase} className="flex gap-2">
            <span className="font-bold text-teal-700">•</span>
            <span>{frase}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 border-t border-slate-200 pt-3.5">
        <button
          type="button"
          className="text-xs font-semibold text-ocean underline underline-offset-2 hover:text-teal-900"
          aria-expanded={mostrarContexto}
          onClick={() => setMostrarContexto((atual) => !atual)}
        >
          {mostrarContexto
            ? 'Ocultar contexto da temporada'
            : 'Adicionar contexto para a IA (ex.: verão chuvoso / El Niño)'}
        </button>

        {mostrarContexto && (
          <input
            type="text"
            maxLength={240}
            value={contextoGeral}
            disabled={carregando}
            placeholder="Ex.: temporada mais chuvosa por causa do El Niño..."
            aria-label="Contexto geral da temporada para a IA"
            onChange={(e) => setContextoGeral(e.target.value)}
            className="form-input mt-2 py-2 text-sm"
          />
        )}

        <button
          type="button"
          disabled={carregando}
          onClick={() => void gerarAnalise()}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0e3252] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#134e6f] disabled:opacity-60"
        >
          {carregando
            ? 'Analisando temporada com IA…'
            : analise
              ? 'Atualizar análise detalhada com IA'
              : 'Gerar análise detalhada com IA'}
        </button>

        {erro && (
          <p role="alert" className="mt-3 text-xs text-red-700">
            {erro}
          </p>
        )}

        {analise && (
          <div className="mt-3 space-y-2 rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs leading-relaxed text-slate-800">
            <p className="font-extrabold text-teal-900">Leitura executiva (IA · Gemini)</p>
            <p>
              <strong>Tendência:</strong> {analise.tendencia}
            </p>
            <p>
              <strong>Ponto de atenção:</strong> {analise.atencao}
            </p>
            <p>
              <strong>Próximo passo:</strong> {analise.proximoPasso}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
