import { formatarMesCurto } from '../utils/datasLote'

type PainelDicaFotoIaProps = {
  aberto: boolean
  onAlternar: () => void
  mesReferencia: string
  onMudarMes: (valor: string) => void
  contexto: string
  onMudarContexto: (valor: string) => void
  desabilitado: boolean
  placeholderContexto: string
  tema: 'escuro' | 'claro'
}

export default function PainelDicaFotoIa({
  aberto,
  onAlternar,
  mesReferencia,
  onMudarMes,
  contexto,
  onMudarContexto,
  desabilitado,
  placeholderContexto,
  tema,
}: PainelDicaFotoIaProps) {
  const escuro = tema === 'escuro'
  const temDica = Boolean(mesReferencia || contexto.trim())
  const resumoDica = [
    mesReferencia ? formatarMesCurto(mesReferencia) : '',
    contexto.trim().slice(0, 32),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className={escuro ? 'pt-1' : 'mt-3'}>
      <button
        type="button"
        className={
          escuro
            ? 'text-left text-xs font-semibold text-teal-200 underline underline-offset-2 transition hover:text-white'
            : 'text-xs font-semibold text-ocean underline underline-offset-2 hover:text-teal-900'
        }
        aria-expanded={aberto}
        onClick={onAlternar}
      >
        {aberto
          ? 'Ocultar mês/dica para a IA'
          : temDica
            ? `Dica ativa: ${resumoDica}`
            : 'Foto de outro mês/ano? Informar dica para a IA'}
      </button>

      {aberto && (
        <div
          className={
            escuro
              ? 'mt-2.5 grid gap-2.5 rounded-2xl bg-white/10 p-3 sm:grid-cols-[180px_1fr]'
              : 'mt-2.5 grid gap-3 rounded-xl border border-teal-200/80 bg-white p-3.5 sm:grid-cols-[180px_1fr]'
          }
        >
          <label
            className={
              escuro ? 'text-xs font-semibold text-teal-100' : 'text-xs font-bold text-slate-700'
            }
          >
            Mês/ano de referência
            <input
              type="month"
              value={mesReferencia}
              disabled={desabilitado}
              onChange={(e) => onMudarMes(e.target.value)}
              className={
                escuro
                  ? 'mt-1 w-full rounded-xl border border-white/20 bg-white px-3 py-2 text-sm font-normal text-slate-900'
                  : 'form-input mt-1 py-2 text-sm font-normal'
              }
            />
          </label>
          <label
            className={
              escuro ? 'text-xs font-semibold text-teal-100' : 'text-xs font-bold text-slate-700'
            }
          >
            Instrução opcional para a IA
            <input
              type="text"
              maxLength={240}
              value={contexto}
              disabled={desabilitado}
              placeholder={placeholderContexto}
              onChange={(e) => onMudarContexto(e.target.value)}
              className={
                escuro
                  ? 'mt-1 w-full rounded-xl border border-white/20 bg-white px-3 py-2 text-sm font-normal text-slate-900 placeholder:text-slate-400'
                  : 'form-input mt-1 py-2 text-sm font-normal'
              }
            />
          </label>
        </div>
      )}
    </div>
  )
}
