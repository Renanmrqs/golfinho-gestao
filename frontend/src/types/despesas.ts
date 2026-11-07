export type Despesa = {
  id: string
  data: string
  descricao: string
  valorCentavos: number
}

export type DadosDespesa = Omit<Despesa, 'id'>
