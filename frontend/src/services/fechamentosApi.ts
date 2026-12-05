import type { DadosFechamento, Fechamento, ValoresFechamento } from '../types/fechamentos'
import { dataValida, somarCentavos } from '../utils/financeiro'
import { solicitarFinanceiro } from './apiFinanceira'

const idValido = (valor: unknown): valor is string =>
  typeof valor === 'string' && /^[a-zA-Z0-9-]{1,64}$/.test(valor)

const inteiroPositivo = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 1

export function converterFechamentoApi(valor: unknown): Fechamento {
  if (typeof valor !== 'object' || valor === null) {
    throw new Error('Resposta inválida de fechamento.')
  }
  const item = valor as Record<string, unknown>
  if (!idValido(item.id) || typeof item.data !== 'string' || !dataValida(item.data)) {
    throw new Error('Identificador ou data inválida no fechamento recebido.')
  }
  if (!inteiroPositivo(item.versao)) {
    throw new Error('Versão inválida no fechamento recebido.')
  }
  const parcelas = [item.dinheiro_centavos, item.pix_centavos, item.cartao_centavos]
  if (!parcelas.every((centavos) => typeof centavos === 'number')) {
    throw new Error('Valores inválidos no fechamento recebido.')
  }
  const soma = somarCentavos(parcelas as number[])
  if (soma === null) {
    throw new Error('Soma do fechamento recebido excede o limite seguro.')
  }
  if ('total_centavos' in item && item.total_centavos !== soma) {
    throw new Error('Total divergente no fechamento recebido.')
  }
  const apenasTotal = item.apenas_total === true
  if (apenasTotal && (item.pix_centavos !== 0 || item.cartao_centavos !== 0)) {
    throw new Error('Fechamento apenas total não deve separar Pix ou Cartão.')
  }
  const observacao =
    typeof item.observacao === 'string' && item.observacao.trim()
      ? item.observacao.trim().slice(0, 160)
      : undefined
  return {
    id: item.id,
    data: item.data,
    dinheiroCentavos: item.dinheiro_centavos as number,
    pixCentavos: item.pix_centavos as number,
    cartaoCentavos: item.cartao_centavos as number,
    versao: item.versao,
    ...(apenasTotal ? { apenasTotal: true } : {}),
    ...(observacao ? { observacao } : {}),
    ...(idValido(item.criado_por_id) ? { criadoPorId: item.criado_por_id } : {}),
    ...(idValido(item.atualizado_por_id) ? { atualizadoPorId: item.atualizado_por_id } : {}),
  }
}

function validarValores(valores: ValoresFechamento): void {
  const soma = somarCentavos([
    valores.dinheiroCentavos,
    valores.pixCentavos,
    valores.cartaoCentavos,
  ])
  if (soma === null) throw new Error('Valores de fechamento inválidos.')
  if (valores.apenasTotal && (valores.pixCentavos !== 0 || valores.cartaoCentavos !== 0)) {
    throw new Error('No modo somente total, Pix e Cartão devem ser zero.')
  }
}

export async function listarFechamentos(
  periodo?: { inicio?: string; fim?: string },
  signal?: AbortSignal,
): Promise<Fechamento[]> {
  const parametros = new URLSearchParams()
  if (periodo?.inicio) parametros.set('inicio', periodo.inicio)
  if (periodo?.fim) parametros.set('fim', periodo.fim)
  const sufixo = parametros.size > 0 ? `?${parametros.toString()}` : ''
  const resposta = await solicitarFinanceiro<unknown[]>(`fechamentos${sufixo}`, 'GET', undefined, signal)
  if (!Array.isArray(resposta)) throw new Error('Lista inválida de fechamentos.')
  return resposta.map(converterFechamentoApi)
}

export async function buscarFechamentoPorData(data: string): Promise<Fechamento | null> {
  if (!dataValida(data)) throw new Error('Data inválida.')
  const encontrados = await listarFechamentos({ inicio: data, fim: data })
  return encontrados.find((item) => item.data === data) ?? null
}

export async function criarFechamento(
  dados: DadosFechamento,
  opcoes?: { notificar?: boolean },
): Promise<Fechamento> {
  if (!dataValida(dados.data)) throw new Error('Data inválida.')
  validarValores(dados)
  const sufixo = opcoes?.notificar === false ? '?notificar=false' : ''
  const observacaoLimpa = dados.observacao?.trim().slice(0, 160)
  const resposta = await solicitarFinanceiro<unknown>(`fechamentos${sufixo}`, 'POST', {
    data: dados.data,
    dinheiro_centavos: dados.dinheiroCentavos,
    pix_centavos: dados.pixCentavos,
    cartao_centavos: dados.cartaoCentavos,
    ...(dados.apenasTotal ? { apenas_total: true } : {}),
    ...(observacaoLimpa ? { observacao: observacaoLimpa } : {}),
  })
  return converterFechamentoApi(resposta)
}

export async function editarFechamento(
  id: string,
  versao: number,
  valores: ValoresFechamento & { data?: string },
  opcoes?: { notificar?: boolean },
): Promise<Fechamento> {
  if (!idValido(id) || !inteiroPositivo(versao)) throw new Error('Referência de edição inválida.')
  if (valores.data !== undefined && !dataValida(valores.data)) {
    throw new Error('Data inválida.')
  }
  validarValores(valores)
  const sufixo = opcoes?.notificar === false ? '?notificar=false' : ''
  const resposta = await solicitarFinanceiro<unknown>(
    `fechamentos/${encodeURIComponent(id)}${sufixo}`,
    'PUT',
    {
      ...(valores.data !== undefined ? { data: valores.data } : {}),
      dinheiro_centavos: valores.dinheiroCentavos,
      pix_centavos: valores.pixCentavos,
      cartao_centavos: valores.cartaoCentavos,
      ...(valores.apenasTotal !== undefined ? { apenas_total: valores.apenasTotal } : {}),
      ...(valores.observacao !== undefined
        ? { observacao: valores.observacao.trim().slice(0, 160) || null }
        : {}),
      versao,
    },
  )
  return converterFechamentoApi(resposta)
}

export async function excluirFechamento(id: string, versao: number): Promise<void> {
  if (!idValido(id) || !inteiroPositivo(versao)) throw new Error('Referência de exclusão inválida.')
  await solicitarFinanceiro<void>(
    `fechamentos/${encodeURIComponent(id)}?versao=${versao}`,
    'DELETE',
  )
}
