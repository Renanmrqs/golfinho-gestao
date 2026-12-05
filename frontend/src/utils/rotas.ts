export type PaginaApp = 'dashboard' | 'temporada' | 'fechamentos' | 'despesas' | 'contas' | 'historico'

const CAMINHOS: Record<PaginaApp, string> = {
  dashboard: '/',
  temporada: '/temporada',
  fechamentos: '/fechamentos',
  despesas: '/despesas',
  contas: '/contas',
  historico: '/historico',
}

const TITULOS: Record<PaginaApp, string> = {
  dashboard: 'Golfinho Gestão · Peixaria Golfinho',
  temporada: 'Temporada · Golfinho Gestão',
  fechamentos: 'Fechamentos diários · Golfinho Gestão',
  despesas: 'Despesas · Golfinho Gestão',
  contas: 'Contas a pagar · Golfinho Gestão',
  historico: 'Histórico de alterações · Golfinho Gestão',
}

export function paginaDaUrl(pathname: string): PaginaApp {
  const limpo = pathname.trim().toLowerCase().replace(/\/+$/, '') || '/'
  if (limpo === '/temporada') return 'temporada'
  if (limpo === '/fechamentos') return 'fechamentos'
  if (limpo === '/despesas') return 'despesas'
  if (limpo === '/contas') return 'contas'
  if (limpo === '/historico') return 'historico'
  return 'dashboard'
}

export function caminhoDaPagina(pagina: PaginaApp): string {
  return CAMINHOS[pagina]
}

export function tituloDaPagina(pagina: PaginaApp): string {
  return TITULOS[pagina]
}
