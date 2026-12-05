import { dataValida } from '../utils/financeiro'
import { solicitarFinanceiro } from './apiFinanceira'

export type SugestaoDespesaFoto = {
  data: string
  descricao: string
  valorCentavos: number
}

export type SugestaoFechamentoFoto = {
  data: string
  apenasTotal: boolean
  dinheiroCentavos: number
  pixCentavos: number
  cartaoCentavos: number
  totalCentavos: number
}

function centavosPositivos(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 0
}

export function converterSugestoesDespesaApi(resposta: unknown): SugestaoDespesaFoto[] {
  if (typeof resposta !== 'object' || resposta === null) {
    throw new Error('Resposta inválida da leitura por foto.')
  }
  const lista = (resposta as Record<string, unknown>).despesas
  if (!Array.isArray(lista)) {
    throw new Error('Lista de despesas lidas inválida.')
  }
  const validas: SugestaoDespesaFoto[] = []
  for (const item of lista) {
    if (typeof item !== 'object' || item === null) continue
    const reg = item as Record<string, unknown>
    if (
      typeof reg.data === 'string' &&
      dataValida(reg.data) &&
      typeof reg.descricao === 'string' &&
      reg.descricao.trim().length > 0 &&
      centavosPositivos(reg.valor_centavos) &&
      reg.valor_centavos > 0
    ) {
      validas.push({
        data: reg.data,
        descricao: reg.descricao.trim().slice(0, 160),
        valorCentavos: reg.valor_centavos,
      })
    }
  }
  return validas
}

export function converterSugestoesFechamentoApi(resposta: unknown): SugestaoFechamentoFoto[] {
  if (typeof resposta !== 'object' || resposta === null) {
    throw new Error('Resposta inválida da leitura por foto.')
  }
  const lista = (resposta as Record<string, unknown>).fechamentos
  if (!Array.isArray(lista)) {
    throw new Error('Lista de fechamentos lidos inválida.')
  }
  const validos: SugestaoFechamentoFoto[] = []
  for (const item of lista) {
    if (typeof item !== 'object' || item === null) continue
    const reg = item as Record<string, unknown>
    if (
      typeof reg.data === 'string' &&
      dataValida(reg.data) &&
      typeof reg.apenas_total === 'boolean' &&
      centavosPositivos(reg.dinheiro_centavos) &&
      centavosPositivos(reg.pix_centavos) &&
      centavosPositivos(reg.cartao_centavos) &&
      centavosPositivos(reg.total_centavos) &&
      reg.total_centavos > 0
    ) {
      validos.push({
        data: reg.data,
        apenasTotal: reg.apenas_total,
        dinheiroCentavos: reg.dinheiro_centavos,
        pixCentavos: reg.pix_centavos,
        cartaoCentavos: reg.cartao_centavos,
        totalCentavos: reg.total_centavos,
      })
    }
  }
  return validos
}

export type OpcoesLeituraFoto = {
  mesReferencia?: string
  contexto?: string
}

function montarCorpoFoto(
  tipo: 'despesas' | 'fechamentos',
  mimeType: string,
  imagemBase64: string,
  opcoes?: OpcoesLeituraFoto,
) {
  const mes = opcoes?.mesReferencia?.trim()
  const contexto = opcoes?.contexto?.trim()
  return {
    tipo,
    mime_type: mimeType,
    imagem_base64: imagemBase64,
    ...(mes ? { mes_referencia: mes } : {}),
    ...(contexto ? { contexto: contexto.slice(0, 240) } : {}),
  }
}

export async function lerFotoDespesas(
  mimeType: string,
  imagemBase64: string,
  opcoes?: OpcoesLeituraFoto,
): Promise<SugestaoDespesaFoto[]> {
  const resposta = await solicitarFinanceiro<unknown>(
    'ia/ler-foto',
    'POST',
    montarCorpoFoto('despesas', mimeType, imagemBase64, opcoes),
  )
  return converterSugestoesDespesaApi(resposta)
}

export async function lerFotoFechamentos(
  mimeType: string,
  imagemBase64: string,
  opcoes?: OpcoesLeituraFoto,
): Promise<SugestaoFechamentoFoto[]> {
  const resposta = await solicitarFinanceiro<unknown>(
    'ia/ler-foto',
    'POST',
    montarCorpoFoto('fechamentos', mimeType, imagemBase64, opcoes),
  )
  return converterSugestoesFechamentoApi(resposta)
}
