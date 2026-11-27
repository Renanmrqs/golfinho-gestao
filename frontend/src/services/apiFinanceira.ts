export class ErroApiFinanceira extends Error {
  status: number

  constructor(status: number, mensagem: string) {
    super(mensagem)
    this.status = status
  }
}

type OuvinteAutorizacao = (status: 401 | 403) => void
const ouvintes = new Set<OuvinteAutorizacao>()

export function aoPerderAutorizacao(ouvinte: OuvinteAutorizacao): () => void {
  ouvintes.add(ouvinte)
  return () => { ouvintes.delete(ouvinte) }
}

const mensagensPadrao: Record<number, string> = {
  401: 'Sua sessão terminou. Entre novamente.',
  403: 'Selecione um perfil ativo ou confira sua permissão de acesso.',
  404: 'Registro não encontrado. Atualize a lista.',
  409: 'Este registro foi alterado ou já existe. Atualize a lista e confira.',
  422: 'Confira os dados informados.',
  503: 'O servidor ou banco está indisponível no momento. Tente novamente.',
}

async function extrairDetalheSeguro(resposta: Response): Promise<string | null> {
  if (resposta.status === 401 || resposta.status === 403 || resposta.status >= 500) return null
  const tipo = resposta.headers.get('content-type') ?? ''
  if (!tipo.includes('application/json')) return null
  try {
    const corpo: unknown = await resposta.json()
    if (
      typeof corpo === 'object' &&
      corpo !== null &&
      'detail' in corpo &&
      typeof corpo.detail === 'string' &&
      corpo.detail.trim().length > 0 &&
      corpo.detail.length <= 200
    ) {
      return corpo.detail
    }
  } catch {
    return null
  }
  return null
}

export async function solicitarFinanceiro<T>(
  caminho: string,
  metodo: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
  dados?: object,
  signal?: AbortSignal,
): Promise<T> {
  let resposta: Response
  try {
    const headers: Record<string, string> = {}
    if (metodo !== 'GET') headers['X-Golfinho-Request'] = '1'
    if (dados !== undefined) headers['Content-Type'] = 'application/json'

    resposta = await fetch(`/api/v1/${caminho}`, {
      method: metodo,
      credentials: 'include',
      cache: 'no-store',
      signal,
      headers,
      body: dados !== undefined ? JSON.stringify(dados) : undefined,
    })
  } catch (erro) {
    if (signal?.aborted) throw erro
    throw new ErroApiFinanceira(
      0,
      'Não foi possível conectar ao servidor. Confira sua conexão e tente novamente.',
    )
  }

  if (!resposta.ok) {
    if (resposta.status === 401 || resposta.status === 403) {
      const codigo = resposta.status
      ouvintes.forEach((ouvinte) => ouvinte(codigo))
    }
    const detalhe = await extrairDetalheSeguro(resposta)
    const mensagem =
      detalhe ??
      mensagensPadrao[resposta.status] ??
      'Não foi possível concluir a operação. Tente novamente.'
    throw new ErroApiFinanceira(resposta.status, mensagem)
  }

  return resposta.status === 204 ? (undefined as T) : ((await resposta.json()) as T)
}
