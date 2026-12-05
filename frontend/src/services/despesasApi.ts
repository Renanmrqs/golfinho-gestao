import type { DadosDespesa, Despesa } from '../types/despesas'
import { dataValida } from '../utils/financeiro'
import { solicitarFinanceiro } from './apiFinanceira'

const idValido = (valor: unknown): valor is string =>
  typeof valor === 'string' && /^[a-zA-Z0-9-]{1,64}$/.test(valor)

const inteiroPositivo = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 1

const centavosValidos = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 0

export function dadosDespesaValidos(dados: unknown): dados is DadosDespesa {
  if (typeof dados !== 'object' || dados === null) return false
  const item = dados as Record<string, unknown>
  return (
    typeof item.data === 'string' &&
    dataValida(item.data) &&
    typeof item.descricao === 'string' &&
    item.descricao.trim().length > 0 &&
    item.descricao.trim().length <= 160 &&
    centavosValidos(item.valorCentavos)
  )
}

export function converterDespesaApi(valor: unknown): Despesa {
  if (typeof valor !== 'object' || valor === null) {
    throw new Error('Resposta inválida de despesa.')
  }
  const item = valor as Record<string, unknown>
  if (
    !idValido(item.id) ||
    typeof item.data !== 'string' ||
    !dataValida(item.data) ||
    typeof item.descricao !== 'string' ||
    item.descricao.trim().length === 0 ||
    item.descricao.length > 160 ||
    !centavosValidos(item.valor_centavos) ||
    !inteiroPositivo(item.versao)
  ) {
    throw new Error('Campos inválidos na despesa recebida.')
  }
  const origem = item.origem_conta_id
  if (origem !== null && origem !== undefined && !idValido(origem)) {
    throw new Error('Vínculo de conta inválido na despesa recebida.')
  }
  return {
    id: item.id,
    data: item.data,
    ...(item.apenas_mes === true ? { apenasMes: true } : {}),
    descricao: item.descricao,
    valorCentavos: item.valor_centavos,
    versao: item.versao,
    ...(origem ? { origemContaId: origem } : {}),
    ...(idValido(item.criado_por_id) ? { criadoPorId: item.criado_por_id } : {}),
    ...(idValido(item.atualizado_por_id) ? { atualizadoPorId: item.atualizado_por_id } : {}),
  }
}

export async function listarDespesas(
  periodo?: { inicio?: string; fim?: string },
  signal?: AbortSignal,
): Promise<Despesa[]> {
  const parametros = new URLSearchParams()
  if (periodo?.inicio) parametros.set('inicio', periodo.inicio)
  if (periodo?.fim) parametros.set('fim', periodo.fim)
  const sufixo = parametros.size > 0 ? `?${parametros.toString()}` : ''
  const resposta = await solicitarFinanceiro<unknown[]>(`despesas${sufixo}`, 'GET', undefined, signal)
  if (!Array.isArray(resposta)) throw new Error('Lista inválida de despesas.')
  return resposta.map(converterDespesaApi)
}

export async function criarDespesa(dados: DadosDespesa): Promise<Despesa> {
  if (!dadosDespesaValidos(dados)) throw new Error('Despesa inválida.')
  const resposta = await solicitarFinanceiro<unknown>('despesas', 'POST', {
    data: dados.data,
    apenas_mes: Boolean(dados.apenasMes),
    descricao: dados.descricao.trim(),
    valor_centavos: dados.valorCentavos,
  })
  return converterDespesaApi(resposta)
}

export async function editarDespesa(despesa: Despesa, dados: DadosDespesa): Promise<Despesa> {
  if (despesa.origemContaId) {
    throw new Error('Corrija esta despesa em Contas a pagar.')
  }
  if (!idValido(despesa.id) || !inteiroPositivo(despesa.versao) || !dadosDespesaValidos(dados)) {
    throw new Error('Despesa inválida.')
  }
  const resposta = await solicitarFinanceiro<unknown>(
    `despesas/${encodeURIComponent(despesa.id)}`,
    'PUT',
    {
      data: dados.data,
      apenas_mes: Boolean(dados.apenasMes),
      descricao: dados.descricao.trim(),
      valor_centavos: dados.valorCentavos,
      versao: despesa.versao,
    },
  )
  return converterDespesaApi(resposta)
}

export async function excluirDespesa(despesa: Despesa): Promise<void> {
  if (despesa.origemContaId) {
    throw new Error('Gerencie o pagamento pela conta de origem.')
  }
  if (!idValido(despesa.id) || !inteiroPositivo(despesa.versao)) {
    throw new Error('Referência de despesa inválida.')
  }
  await solicitarFinanceiro<void>(
    `despesas/${encodeURIComponent(despesa.id)}?versao=${despesa.versao}`,
    'DELETE',
  )
}
