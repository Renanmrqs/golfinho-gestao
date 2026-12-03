import { solicitarFinanceiro } from './apiFinanceira'

export type WifiLoja =
  | { configurado: false; ssid: null; senha: null }
  | { configurado: true; ssid: string; senha: string }

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

export async function obterWifiLoja(signal?: AbortSignal): Promise<WifiLoja> {
  const resposta = await solicitarFinanceiro<unknown>('/api/v1/wifi', 'GET', undefined, signal)
  if (!ehObjeto(resposta) || typeof resposta.configurado !== 'boolean') {
    throw new Error('A API retornou dados inesperados para o Wi-Fi.')
  }
  if (!resposta.configurado) {
    return { configurado: false, ssid: null, senha: null }
  }
  if (
    typeof resposta.ssid !== 'string' ||
    !resposta.ssid.trim() ||
    typeof resposta.senha !== 'string' ||
    !resposta.senha.trim()
  ) {
    throw new Error('Os dados do Wi-Fi retornados pela API estão incompletos.')
  }
  return {
    configurado: true,
    ssid: resposta.ssid.trim(),
    senha: resposta.senha.trim(),
  }
}
