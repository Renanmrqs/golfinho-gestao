import type { ContaPagar } from '../../types/contas'
import { situacaoConta } from '../../utils/contas'
import { moeda } from '../../utils/financeiro'
import { textoAutoria } from '../../utils/historico'
import type { AcaoConta } from './DialogoAcaoConta'

type ItemContaProps = {
  conta: ContaPagar
  hoje: string
  mapaPerfis?: Record<string, string>
  onEditar: (conta: ContaPagar) => void
  onAcao: (acao: AcaoConta) => void
}

export default function ItemConta({ conta, hoje, mapaPerfis = {}, onEditar, onAcao }: ItemContaProps) {
  const status = situacaoConta(conta, hoje)
  const rotulo = { paga: 'Paga', vencida: 'Vencida', pendente: 'Pendente' }[status]
  const autoria = textoAutoria(conta.criadoPorId, conta.atualizadoPorId, mapaPerfis)
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="min-w-0 break-words">{conta.descricao}</h3>
        <strong>{moeda(conta.valorCentavos)}</strong>
      </div>
      <p className="mt-2 text-sm text-muted">
        Vencimento: {conta.vencimento.split('-').reverse().join('/')} ·{' '}
        <span className={status === 'vencida' ? 'font-semibold text-red-700' : ''}>{rotulo}</span>
        {autoria ? ` · ${autoria}` : ''}
      </p>
      {conta.pagamento && (
        <p className="mt-1 text-sm text-muted">Pagamento: {conta.pagamento.data.split('-').reverse().join('/')}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-3">
        {conta.pagamento ? (
          <button type="button" className="secondary-button" onClick={() => onAcao({ tipo: 'desfazer', conta })}>
            Desfazer pagamento
          </button>
        ) : (
          <>
            <button type="button" className="secondary-button" onClick={() => onAcao({ tipo: 'pagar', conta })}>
              Registrar pagamento
            </button>
            <button type="button" className="secondary-button" onClick={() => onEditar(conta)}>
              Editar
            </button>
            <button type="button" className="danger-button" onClick={() => onAcao({ tipo: 'excluir', conta })}>
              Excluir
            </button>
          </>
        )}
      </div>
    </li>
  )
}
