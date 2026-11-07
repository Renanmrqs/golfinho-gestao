export type DadosConta = {
  descricao: string
  vencimento: string
  valorCentavos: number
}

export type ContaPagar = DadosConta & {
  id: string
  pagamento: { data: string } | null
}

export type SituacaoConta = 'pendente' | 'vencida' | 'paga'
