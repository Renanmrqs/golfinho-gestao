export type ModuloHistorico = 'fechamentos' | 'despesas' | 'contas'
export type FiltroModuloHistorico = 'todos' | ModuloHistorico

export type ItemHistorico = {
  id: string
  modulo: ModuloHistorico
  registroId: string
  acao: string
  perfilId: string
  perfilNome: string
  ocorridoEm: string
  antes: Record<string, unknown> | null
  depois: Record<string, unknown>
}
