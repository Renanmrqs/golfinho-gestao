export type DadosDespesa = {
  data: string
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
