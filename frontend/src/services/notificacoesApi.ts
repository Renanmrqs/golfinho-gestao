import { solicitarFinanceiro } from './apiFinanceira'

export function urlBase64ParaUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64Url.length % 4)) % 4)
  const base64 = (base64Url + padding).replace(/-/g, '+').replace(/_/g, '/')
  const bruto = atob(base64)
  const buffer = new ArrayBuffer(bruto.length)
  const bytes = new Uint8Array(buffer)
  for (let i = 0; i < bruto.length; i++) {
    bytes[i] = bruto.charCodeAt(i)
  }
  return bytes
}

export async function buscarChavePublicaPush(): Promise<string> {
  const resposta = await solicitarFinanceiro<{ chave_publica?: unknown }>(
    'notificacoes/chave-publica',
    'GET',
  )
  if (!resposta || typeof resposta.chave_publica !== 'string' || resposta.chave_publica.length < 40) {
    throw new Error('Chave pública de notificações inválida.')
  }
  return resposta.chave_publica
}

export async function salvarInscricaoPush(inscricao: {
  endpoint: string
  keys: { p256dh: string; auth: string }
}): Promise<void> {
  await solicitarFinanceiro('notificacoes/inscricoes', 'POST', inscricao)
}

export async function desativarInscricaoPush(endpoint: string): Promise<void> {
  await solicitarFinanceiro('notificacoes/desativar', 'POST', { endpoint })
}

export async function dispararTestePush(endpoint?: string): Promise<number> {
  const resp = await solicitarFinanceiro<{ enviados?: unknown }>('notificacoes/teste', 'POST', {
    ...(endpoint ? { endpoint } : {}),
  })
  return typeof resp?.enviados === 'number' ? resp.enviados : 0
}
