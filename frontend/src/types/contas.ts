export type DadosConta = {
  descricao: string
  vencimento: string
  valorCentavos: number
}

export type ContaPagar = DadosConta & {
  id: string
  versao: number
  pagamento: { data: string } | null
  criadoPorId?: string
  atualizadoPorId?: string
}

export type SituacaoConta = 'pendente' | 'vencida' | 'paga'
