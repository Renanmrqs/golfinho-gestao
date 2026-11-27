export type ValoresFechamento = {
  dinheiroCentavos: number
  pixCentavos: number
  cartaoCentavos: number
}

export type DadosFechamento = ValoresFechamento & {
  data: string
}

export type Fechamento = DadosFechamento & {
  id: string
  versao: number
}
