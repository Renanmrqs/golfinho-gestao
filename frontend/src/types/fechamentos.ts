export type ValoresFechamento = {
  dinheiroCentavos: number
  pixCentavos: number
  cartaoCentavos: number
  apenasTotal?: boolean
  observacao?: string
}

export type DadosFechamento = ValoresFechamento & {
  data: string
}

export type Fechamento = DadosFechamento & {
  id: string
  versao: number
  criadoPorId?: string
  atualizadoPorId?: string
}
