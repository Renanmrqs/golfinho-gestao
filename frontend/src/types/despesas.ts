export type Despesa = {
  id: string
  data: string
  descricao: string
  valorCentavos: number
  origemContaId?: string
}

export type DadosDespesa = Omit<Despesa, 'id' | 'origemContaId'>
