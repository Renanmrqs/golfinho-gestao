import { useState } from 'react'

const ATALHOS_CONTEXTO = ['Chuva', 'Sol / movimento', 'Feriado', 'Faltou mercadoria'] as const

type CampoObservacaoFechamentoProps = {
  valor: string
  onAlterar: (texto: string) => void
  desabilitado: boolean
}

export default function CampoObservacaoFechamento({
  valor,
  onAlterar,
  desabilitado,
}: CampoObservacaoFechamentoProps) {
  const [aberto, setAberto] = useState(Boolean(valor.trim()))

  function aplicarAtalho(etiqueta: string) {
    const atual = valor.trim()
    if (!atual) {
      onAlterar(etiqueta)
      return
    }
    if (atual.toLowerCase().includes(etiqueta.toLowerCase())) return
    onAlterar(`${atual} · ${etiqueta}`.slice(0, 160))
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        disabled={desabilitado}
        aria-expanded={aberto}
        onClick={() => setAberto((estado) => !estado)}
        className="text-xs font-semibold text-ocean underline underline-offset-2 hover:text-teal-900"
      >
        {aberto
          ? 'Ocultar observação do dia'
          : valor.trim()
            ? `Observação: ${valor.trim().slice(0, 40)}`
            : 'Anotar clima ou observação do dia (opcional)'}
      </button>

      {aberto && (
        <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex flex-wrap gap-1.5">
            {ATALHOS_CONTEXTO.map((etiqueta) => (
              <button
                key={etiqueta}
                type="button"
                disabled={desabilitado}
                onClick={() => aplicarAtalho(etiqueta)}
                className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-teal-600 hover:text-teal-900"
              >
                + {etiqueta}
              </button>
            ))}
          </div>
          <input
            type="text"
            maxLength={160}
            value={valor}
            disabled={desabilitado}
            placeholder="Ex.: chuva o dia todo, movimento fraco..."
            aria-label="Observação ou clima do dia"
            onChange={(event) => onAlterar(event.target.value)}
            className="form-input mt-2.5 py-2 text-sm"
          />
        </div>
      )}
    </div>
  )
}
