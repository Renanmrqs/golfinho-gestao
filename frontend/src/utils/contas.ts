import type { ContaPagar, DadosConta, SituacaoConta } from '../types/contas'
import { dataValida } from './financeiro'

export function hojeBrasil(): string {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date())
  const parte = (tipo: string) => partes.find((item) => item.type === tipo)!.value
  return `${parte('year')}-${parte('month')}-${parte('day')}`
}

export function dadosContaValidos(valor: unknown): valor is DadosConta {
  if (typeof valor !== 'object' || valor === null) return false
  if (!('descricao' in valor) || !('vencimento' in valor) || !('valorCentavos' in valor)) return false
  return typeof valor.descricao === 'string' && valor.descricao.trim().length > 0
    && valor.descricao.length <= 160
    && typeof valor.vencimento === 'string' && dataValida(valor.vencimento)
    && typeof valor.valorCentavos === 'number' && Number.isSafeInteger(valor.valorCentavos)
    && valor.valorCentavos >= 0
}

export function ehConta(valor: unknown): valor is ContaPagar {
  if (!dadosContaValidos(valor) || !('id' in valor) || !('pagamento' in valor)) return false
  if (typeof valor.id !== 'string' || !/^[a-zA-Z0-9-]{1,64}$/.test(valor.id)) return false
  const pagamento = valor.pagamento
  return pagamento === null || (typeof pagamento === 'object' && pagamento !== null
    && 'data' in pagamento && typeof pagamento.data === 'string' && dataValida(pagamento.data)
    && pagamento.data <= hojeBrasil())
}

export function situacaoConta(conta: ContaPagar, hoje = hojeBrasil()): SituacaoConta {
  return conta.pagamento ? 'paga' : conta.vencimento < hoje ? 'vencida' : 'pendente'
}
