import type { ContaPagar, DadosConta } from '../types/contas'
import { dadosContaValidos, ehConta, hojeBrasil } from '../utils/contas'
import { dataValida } from '../utils/financeiro'

const prefixo = 'golfinho:demo:conta:'

export function carregarContas(): ContaPagar[] {
  const contas: ContaPagar[] = []
  for (let indice = 0; indice < localStorage.length; indice++) {
    const chave = localStorage.key(indice)
    if (!chave?.startsWith(prefixo)) continue
    const texto = localStorage.getItem(chave)
    if (texto === null) continue
    try {
      const registro: unknown = JSON.parse(texto)
      if (ehConta(registro) && chave === `${prefixo}${registro.id}`) contas.push(registro)
    } catch { continue }
  }
  return contas.sort((a, b) => a.vencimento.localeCompare(b.vencimento) || a.id.localeCompare(b.id))
}

function buscarConta(id: string): ContaPagar {
  if (!/^[a-zA-Z0-9-]{1,64}$/.test(id)) throw new Error('Identificador inválido.')
  const texto = localStorage.getItem(`${prefixo}${id}`)
  if (texto === null) throw new Error('Conta não encontrada. Atualize a lista.')
  const conta: unknown = JSON.parse(texto)
  if (!ehConta(conta) || conta.id !== id) throw new Error('O registro da conta é inválido.')
  return conta
}

function gravar(conta: ContaPagar): void {
  localStorage.setItem(`${prefixo}${conta.id}`, JSON.stringify(conta))
}

export function salvarContaLocal(dados: DadosConta): void {
  if (!dadosContaValidos(dados)) throw new Error('Informe descrição, vencimento e valor válidos.')
  const conta: ContaPagar = { ...dados, descricao: dados.descricao.trim(), id: crypto.randomUUID(), pagamento: null }
  if (localStorage.getItem(`${prefixo}${conta.id}`) !== null) throw new Error('Identificador já utilizado.')
  gravar(conta)
}

export function atualizarContaLocal(id: string, dados: DadosConta): void {
  if (!dadosContaValidos(dados)) throw new Error('Informe descrição, vencimento e valor válidos.')
  const conta = buscarConta(id)
  if (conta.pagamento) throw new Error('Desfaça o pagamento antes de editar esta conta.')
  gravar({ ...conta, ...dados, descricao: dados.descricao.trim() })
}

export function pagarContaLocal(id: string, data: string): void {
  if (!dataValida(data) || data > hojeBrasil()) throw new Error('Informe uma data de pagamento válida, até hoje.')
  const conta = buscarConta(id)
  if (conta.pagamento) throw new Error('Esta conta já está paga. Atualize a lista.')
  // Uma única escrita: a despesa é derivada deste pagamento, sem gravar uma cópia.
  gravar({ ...conta, pagamento: { data } })
}

export function desfazerPagamentoLocal(id: string): void {
  const conta = buscarConta(id)
  if (!conta.pagamento) throw new Error('Esta conta já está pendente. Atualize a lista.')
  gravar({ ...conta, pagamento: null })
}

export function excluirContaLocal(id: string): void {
  const conta = buscarConta(id)
  if (conta.pagamento) throw new Error('Desfaça o pagamento antes de excluir esta conta.')
  localStorage.removeItem(`${prefixo}${id}`)
}
