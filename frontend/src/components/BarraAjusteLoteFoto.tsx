import { anoMesValido } from '../utils/datasLote'

type BarraAjusteLoteFotoProps = {
  titulo: string
  anoLote: string
  onMudarAno: (valor: string) => void
  onAplicarAno: () => void
  mesLote: string
  onMudarMes: (valor: string) => void
  onAplicarMes: () => void
  rotuloMes: string
  textoBotaoMes: string
  desabilitado: boolean
}

export default function BarraAjusteLoteFoto({
  titulo,
  anoLote,
  onMudarAno,
  onAplicarAno,
  mesLote,
  onMudarMes,
  onAplicarMes,
  rotuloMes,
  textoBotaoMes,
  desabilitado,
}: BarraAjusteLoteFotoProps) {
  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-bold text-slate-700">{titulo}</p>
      <div className="mt-2 flex flex-wrap items-end gap-2.5">
        <label className="text-xs font-semibold text-slate-600">
          Ano
          <input
            type="number"
            min={2000}
            max={2100}
            value={anoLote}
            disabled={desabilitado}
            onChange={(e) => onMudarAno(e.target.value)}
            className="form-input mt-1 w-24 py-1.5 text-sm"
          />
        </label>
        <button
          type="button"
          className="secondary-button py-1.5 text-xs"
          disabled={desabilitado}
          onClick={onAplicarAno}
        >
          Trocar ano de todos
        </button>
        <label className="text-xs font-semibold text-slate-600">
          {rotuloMes}
          <input
            type="month"
            value={mesLote}
            disabled={desabilitado}
            onChange={(e) => onMudarMes(e.target.value)}
            className="form-input mt-1 w-40 py-1.5 text-sm"
          />
        </label>
        <button
          type="button"
          className="secondary-button py-1.5 text-xs"
          disabled={desabilitado || !anoMesValido(mesLote)}
          onClick={onAplicarMes}
        >
          {textoBotaoMes}
        </button>
      </div>
    </div>
  )
}
