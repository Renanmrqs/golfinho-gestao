import Icon from '../Icon'
import { moeda } from '../../utils/financeiro'
import type { ResumoAlertaContas } from '../../utils/resumoDashboard'

type AlertaContasDashboardProps = {
  alerta: ResumoAlertaContas | null
  onOpenContas: () => void
}

export default function AlertaContasDashboard({ alerta, onOpenContas }: AlertaContasDashboardProps) {
  if (alerta === null) return null

  if (alerta.vencidasQuantidade > 0) {
    const plural = alerta.vencidasQuantidade > 1
    return (
      <section
        className="-mx-5 flex flex-wrap items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-5 py-3.5 text-red-900 sm:-mx-9 sm:px-9 lg:mx-0 lg:mt-4 lg:rounded-2xl lg:border"
        aria-label="Aviso de contas vencidas"
      >
        <div className="flex items-start gap-2.5">
          <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
          <div className="text-sm">
            <p className="font-bold">
              {alerta.vencidasQuantidade} {plural ? 'contas vencidas' : 'conta vencida'}
              {alerta.vencidasCentavos !== null ? ` · ${moeda(alerta.vencidasCentavos)}` : ''}
            </p>
            {alerta.vencemHojeQuantidade > 0 && (
              <p className="mt-0.5 text-xs opacity-90">
                +{alerta.vencemHojeQuantidade}{' '}
                {alerta.vencemHojeQuantidade > 1 ? 'vencem hoje' : 'vence hoje'}.
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-red-800 shadow-xs transition hover:bg-red-100"
          onClick={onOpenContas}
        >
          Ver contas →
        </button>
      </section>
    )
  }

  if (alerta.vencemHojeQuantidade > 0) {
    const plural = alerta.vencemHojeQuantidade > 1
    return (
      <section
        className="-mx-5 flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-5 py-3.5 text-amber-950 sm:-mx-9 sm:px-9 lg:mx-0 lg:mt-4 lg:rounded-2xl lg:border"
        aria-label="Aviso de contas vencendo hoje"
      >
        <div className="flex items-start gap-2.5">
          <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <p className="text-sm font-bold">
            {alerta.vencemHojeQuantidade} {plural ? 'contas vencem hoje' : 'conta vence hoje'}
            {alerta.vencemHojeCentavos !== null ? ` · ${moeda(alerta.vencemHojeCentavos)}` : ''}
          </p>
        </div>
        <button
          type="button"
          className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-amber-900 shadow-xs transition hover:bg-amber-100"
          onClick={onOpenContas}
        >
          Abrir contas →
        </button>
      </section>
    )
  }

  return null
}
