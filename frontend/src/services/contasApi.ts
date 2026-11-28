import type { ContaPagar, DadosConta } from '../types/contas'
import { dadosContaValidos, hojeBrasil } from '../utils/contas'
import { dataValida } from '../utils/financeiro'
import { solicitarFinanceiro } from './apiFinanceira'

const idValido = (valor: unknown): valor is string =>
  typeof valor === 'string' && /^[a-zA-Z0-9-]{1,64}$/.test(valor)

const inteiroPositivo = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 1

const centavosValidos = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 0

export function converterContaApi(valor: unknown): ContaPagar {
  if (typeof valor !== 'object' || valor === null) {
    throw new Error('Resposta inválida de conta a pagar.')
  }
  const item = valor as Record<string, unknown>
  if (
    !idValido(item.id) ||
    typeof item.descricao !== 'string' ||
    item.descricao.trim().length === 0 ||
    item.descricao.length > 160 ||
    typeof item.vencimento !== 'string' ||
    !dataValida(item.vencimento) ||
    !centavosValidos(item.valor_centavos) ||
    !inteiroPositivo(item.versao)
  ) {
    throw new Error('Campos inválidos na conta recebida.')
  }
  const dataPago = item.pago_em_data
  if (dataPago !== null && dataPago !== undefined && (typeof dataPago !== 'string' || !dataValida(dataPago))) {
    throw new Error('Data de pagamento inválida na conta recebida.')
  }
  return {
    id: item.id,
    descricao: item.descricao,
    vencimento: item.vencimento,
    valorCentavos: item.valor_centavos,
    versao: item.versao,
    pagamento: dataPago ? { data: dataPago } : null,
    ...(idValido(item.criado_por_id) ? { criadoPorId: item.criado_por_id } : {}),
    ...(idValido(item.atualizado_por_id) ? { atualizadoPorId: item.atualizado_por_id } : {}),
  }
}

export async function listarContas(signal?: AbortSignal): Promise<ContaPagar[]> {
  const resposta = await solicitarFinanceiro<unknown[]>('contas-pagar', 'GET', undefined, signal)
  if (!Array.isArray(resposta)) throw new Error('Lista inválida de contas a pagar.')
  return resposta.map(converterContaApi)
}

export async function criarConta(dados: DadosConta): Promise<ContaPagar> {
  if (!dadosContaValidos(dados)) {
    throw new Error('Informe descrição, vencimento e valor válidos.')
  }
  const resposta = await solicitarFinanceiro<unknown>('contas-pagar', 'POST', {
    descricao: dados.descricao.trim(),
    vencimento: dados.vencimento,
    valor_centavos: dados.valorCentavos,
  })
  return converterContaApi(resposta)
}

export async function editarConta(conta: ContaPagar, dados: DadosConta): Promise<ContaPagar> {
  if (conta.pagamento) {
    throw new Error('Desfaça o pagamento antes de editar esta conta.')
  }
  if (!idValido(conta.id) || !inteiroPositivo(conta.versao) || !dadosContaValidos(dados)) {
    throw new Error('Informe descrição, vencimento e valor válidos.')
  }
  const resposta = await solicitarFinanceiro<unknown>(
    `contas-pagar/${encodeURIComponent(conta.id)}`,
    'PUT',
    {
      descricao: dados.descricao.trim(),
      vencimento: dados.vencimento,
      valor_centavos: dados.valorCentavos,
      versao: conta.versao,
    },
  )
  return converterContaApi(resposta)
}

export async function pagarConta(conta: ContaPagar, data: string): Promise<ContaPagar> {
  if (!dataValida(data) || data > hojeBrasil()) {
    throw new Error('Informe uma data de pagamento válida, até hoje.')
  }
  if (conta.pagamento) {
    throw new Error('Esta conta já está paga. Atualize a lista.')
  }
  if (!idValido(conta.id) || !inteiroPositivo(conta.versao)) {
    throw new Error('Referência de conta inválida.')
  }
  const resposta = await solicitarFinanceiro<unknown>(
    `contas-pagar/${encodeURIComponent(conta.id)}/pagamento`,
    'POST',
    { data, versao: conta.versao },
  )
  return converterContaApi(resposta)
}

export async function desfazerPagamentoConta(conta: ContaPagar): Promise<ContaPagar> {
  if (!conta.pagamento) {
    throw new Error('Esta conta já está pendente. Atualize a lista.')
  }
  if (!idValido(conta.id) || !inteiroPositivo(conta.versao)) {
    throw new Error('Referência de conta inválida.')
  }
  const resposta = await solicitarFinanceiro<unknown>(
    `contas-pagar/${encodeURIComponent(conta.id)}/pagamento?versao=${conta.versao}`,
    'DELETE',
  )
  return converterContaApi(resposta)
}

export async function excluirConta(conta: ContaPagar): Promise<void> {
  if (conta.pagamento) {
    throw new Error('Desfaça o pagamento antes de excluir esta conta.')
  }
  if (!idValido(conta.id) || !inteiroPositivo(conta.versao)) {
    throw new Error('Referência de conta inválida.')
  }
  await solicitarFinanceiro<void>(
    `contas-pagar/${encodeURIComponent(conta.id)}?versao=${conta.versao}`,
    'DELETE',
  )
}
