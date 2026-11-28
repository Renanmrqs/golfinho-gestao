import type { Perfil, SessaoAcesso } from '../types/acesso'

export class ErroAcesso extends Error {
  status: number

  constructor(status: number, mensagem: string) {
    super(mensagem)
    this.status = status
  }
}

async function solicitar<T>(caminho: string, metodo = 'GET', dados?: object, signal?: AbortSignal): Promise<T> {
  let resposta: Response
  try {
    resposta = await fetch(`/api/v1/acesso/${caminho}`, {
      method: metodo,
      credentials: 'include',
      cache: 'no-store',
      signal,
      headers: metodo === 'GET' ? {} : {
        'Content-Type': 'application/json',
        'X-Golfinho-Request': '1',
      },
      body: dados ? JSON.stringify(dados) : undefined,
    })
  } catch (erro) {
    if (signal?.aborted) throw erro
    throw new ErroAcesso(0, 'Não foi possível conectar. Confira sua conexão e tente novamente.')
  }
  if (!resposta.ok) {
    const mensagens: Record<number, string> = {
      401: caminho === 'entrar' ? 'Senha incorreta. Tente novamente.' : 'Sua sessão terminou. Entre novamente.',
      403: 'A solicitação não foi autorizada. Confira a configuração de acesso.',
      404: 'Este perfil não está disponível. Atualize a lista e tente novamente.',
      422: 'Confira os dados informados.',
      429: 'Muitas tentativas seguidas. Aguarde 1 minuto antes de tentar novamente.',
      503: 'O acesso está indisponível. Confira se a API e a senha estão configuradas.',
    }
    throw new ErroAcesso(resposta.status, mensagens[resposta.status] ?? 'Não foi possível concluir. Tente novamente.')
  }
  return resposta.status === 204 ? undefined as T : resposta.json() as Promise<T>
}

export const consultarSessao = (signal?: AbortSignal) => solicitar<SessaoAcesso>('sessao', 'GET', undefined, signal)
export const entrar = (senha: string) => solicitar<SessaoAcesso>('entrar', 'POST', { senha })
export const listarPerfis = () => solicitar<Perfil[]>('perfis')
export const selecionarPerfil = (id: string) => solicitar<SessaoAcesso>('perfil', 'PUT', { perfil_id: id })
export const sair = () => solicitar<void>('sair', 'POST')
