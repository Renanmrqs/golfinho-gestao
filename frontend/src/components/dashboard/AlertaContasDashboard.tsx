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
      <section className="alert-contas-vencidas mt-5" aria-label="Aviso de contas vencidas">
        <div className="flex items-start gap-3">
          <Icon name="alert" className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">
              {alerta.vencidasQuantidade} {plural ? 'contas vencidas' : 'conta vencida'} em aberto
              {alerta.vencidasCentavos !== null ? ` · ${moeda(alerta.vencidasCentavos)}` : ''}
            </p>
            <p className="mt-0.5 text-sm opacity-90">
              {alerta.vencemHojeQuantidade > 0
                ? `Além disso, ${alerta.vencemHojeQuantidade} ${alerta.vencemHojeQuantidade > 1 ? 'vencem' : 'vence'} hoje.`
                : 'Confira os vencimentos e registre a baixa se já foram pagas.'}
            </p>
          </div>
        </div>
        <button type="button" className="secondary-button bg-white" onClick={onOpenContas}>
          Ver contas a pagar <Icon name="arrow" />
        </button>
      </section>
    )
  }

  if (alerta.vencemHojeQuantidade > 0) {
    const plural = alerta.vencemHojeQuantidade > 1
    return (
      <section className="alert-contas-hoje mt-5" aria-label="Aviso de contas vencendo hoje">
        <div className="flex items-start gap-3">
          <Icon name="alert" className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">
              {alerta.vencemHojeQuantidade} {plural ? 'contas vencem hoje' : 'conta vence hoje'}
              {alerta.vencemHojeCentavos !== null ? ` · ${moeda(alerta.vencemHojeCentavos)}` : ''}
            </p>
            <p className="mt-0.5 text-sm opacity-90">Vencimento hoje ainda não é atraso.</p>
          </div>
        </div>
        <button type="button" className="secondary-button bg-white" onClick={onOpenContas}>
          Abrir contas <Icon name="arrow" />
        </button>
      </section>
    )
  }

  return (
    <div className="alert-contas-em-dia mt-5" role="status">
      <Icon name="check" className="shrink-0" />
      <span>Contas em dia: nenhum boleto vencido ou vencendo hoje.</span>
    </div>
  )
}
