import type { FiltroModuloHistorico, ItemHistorico, ModuloHistorico } from '../types/historico'
import { solicitarFinanceiro } from './apiFinanceira'

const MODULOS_VALIDOS = new Set<ModuloHistorico>(['fechamentos', 'despesas', 'contas'])

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

export function converterItemHistoricoApi(valor: unknown): ItemHistorico {
  if (!ehObjeto(valor)) throw new Error('Evento de histórico inválido.')
  const modulo = valor.modulo
  if (
    typeof valor.id !== 'string' ||
    !valor.id ||
    typeof modulo !== 'string' ||
    !MODULOS_VALIDOS.has(modulo as ModuloHistorico) ||
    typeof valor.registro_id !== 'string' ||
    typeof valor.acao !== 'string' ||
    typeof valor.perfil_id !== 'string' ||
    typeof valor.perfil_nome !== 'string' ||
    typeof valor.ocorrido_em !== 'string' ||
    !ehObjeto(valor.depois)
  ) {
    throw new Error('Campos inválidos no histórico recebido.')
  }
  if (valor.antes !== null && valor.antes !== undefined && !ehObjeto(valor.antes)) {
    throw new Error('Estado anterior inválido no histórico recebido.')
  }
  return {
    id: valor.id,
    modulo: modulo as ModuloHistorico,
    registroId: valor.registro_id,
    acao: valor.acao,
    perfilId: valor.perfil_id,
    perfilNome: valor.perfil_nome,
    ocorridoEm: valor.ocorrido_em,
    antes: (valor.antes as Record<string, unknown> | null) ?? null,
    depois: valor.depois,
  }
}

export async function listarHistorico(
  modulo: FiltroModuloHistorico = 'todos',
  limite = 50,
  signal?: AbortSignal,
): Promise<ItemHistorico[]> {
  const params = new URLSearchParams({ modulo, limite: String(limite) })
  const resposta = await solicitarFinanceiro<unknown[]>(`historico?${params.toString()}`, 'GET', undefined, signal)
  if (!Array.isArray(resposta)) throw new Error('Lista inválida de histórico.')
  return resposta.map(converterItemHistoricoApi)
}
