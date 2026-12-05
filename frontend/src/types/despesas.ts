export type DadosDespesa = {
  data: string
  apenasMes?: boolean
  descricao: string
  valorCentavos: number
}

export type Despesa = DadosDespesa & {
  id: string
  versao: number
  origemContaId?: string
  criadoPorId?: string
  atualizadoPorId?: string
}
