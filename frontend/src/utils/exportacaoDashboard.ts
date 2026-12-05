import type { DadosFechamento } from '../types/fechamentos'
import type { Despesa } from '../types/despesas'
import { formatarMesCurto } from './datasLote'
import { moeda } from './financeiro'
import type { Periodo } from './periodo'
import type { ResumoDashboard, ResumoMeiosPagamento } from './resumoDashboard'

export function normalizarTextoBusca(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function filtrarDespesasPorBusca<T extends { descricao: string }>(
  despesas: readonly T[],
  termo: string,
): T[] {
  const busca = normalizarTextoBusca(termo)
  if (!busca) return [...despesas]
  return despesas.filter((item) => normalizarTextoBusca(item.descricao).includes(busca))
}

function dataBr(iso: string): string {
  return iso.split('-').reverse().join('/')
}

export function descreverPeriodo(periodo: Periodo): string {
  if (periodo.inicio && periodo.fim) {
    if (periodo.inicio === periodo.fim) return dataBr(periodo.inicio)
    return `${dataBr(periodo.inicio)} até ${dataBr(periodo.fim)}`
  }
  if (periodo.inicio) return `A partir de ${dataBr(periodo.inicio)}`
  if (periodo.fim) return `Até ${dataBr(periodo.fim)}`
  return 'Todo o histórico registrado'
}

export function gerarTextoResumoWhatsapp(dados: {
  periodo: Periodo
  resumo: ResumoDashboard
  meiosPagamento: ResumoMeiosPagamento | null
  quantidadeFechamentos: number
  quantidadeDespesas: number
}): string | null {
  const { periodo, resumo, meiosPagamento, quantidadeFechamentos, quantidadeDespesas } = dados
  if (
    resumo.faturamentoCentavos === null ||
    resumo.despesasCentavos === null ||
    resumo.diferencaCentavos === null
  ) {
    return null
  }

  const linhas = [
    '*Peixaria Golfinho — Resumo financeiro*',
    `Período: ${descreverPeriodo(periodo)}`,
    '',
    `*Entradas:* ${moeda(resumo.faturamentoCentavos)} (${quantidadeFechamentos} ${quantidadeFechamentos === 1 ? 'fechamento' : 'fechamentos'})`,
  ]

  if (meiosPagamento && meiosPagamento.totalCentavos > 0) {
    linhas.push(
      `• Pix: ${moeda(meiosPagamento.pixCentavos)} | Cartão: ${moeda(meiosPagamento.cartaoCentavos)} | Dinheiro: ${moeda(meiosPagamento.dinheiroCentavos)}`,
    )
  }

  const sinal = resumo.diferencaCentavos > 0 ? '+' : ''
  linhas.push(
    `*Saídas:* ${moeda(resumo.despesasCentavos)} (${quantidadeDespesas} ${quantidadeDespesas === 1 ? 'lançamento' : 'lançamentos'})`,
    `*Balanço simples (Entradas − Saídas):* ${sinal}${moeda(resumo.diferencaCentavos)}`,
  )

  return linhas.join('\n')
}

function reaisCsv(centavos: number): string {
  const negativo = centavos < 0
  const abs = Math.abs(centavos)
  const inteiro = Math.floor(abs / 100)
  const fracao = String(abs % 100).padStart(2, '0')
  return `${negativo ? '-' : ''}${inteiro},${fracao}`
}

function escaparCelulaCsv(valor: string): string {
  const limpo = valor.replace(/\r?\n/g, ' ').trim()
  // Evita interpretação de fórmulas ao abrir em editores de planilha.
  const seguro = /^[=+\-@]/.test(limpo) ? `'${limpo}` : limpo
  if (/[;";]/.test(seguro)) {
    return `"${seguro.replace(/"/g, '""')}"`
  }
  return seguro
}

export function gerarCsvPeriodo(dados: {
  periodo: Periodo
  resumo: ResumoDashboard
  fechamentos: readonly DadosFechamento[]
  despesas: readonly Pick<Despesa, 'data' | 'apenasMes' | 'descricao' | 'valorCentavos' | 'origemContaId'>[]
}): string | null {
  const { periodo, resumo, fechamentos, despesas } = dados
  if (
    resumo.faturamentoCentavos === null ||
    resumo.despesasCentavos === null ||
    resumo.diferencaCentavos === null
  ) {
    return null
  }

  const linhas: string[] = [
    'Peixaria Golfinho - Relatório Financeiro',
    `Período;${escaparCelulaCsv(descreverPeriodo(periodo))}`,
    `Entradas registradas (R$);${reaisCsv(resumo.faturamentoCentavos)}`,
    `Saídas registradas (R$);${reaisCsv(resumo.despesasCentavos)}`,
    `Balanço simples Entradas - Saídas (R$);${reaisCsv(resumo.diferencaCentavos)}`,
    '',
    'Tipo;Data;Descrição / Origem;Dinheiro (R$);Pix (R$);Cartão (R$);Valor Total (R$)',
  ]

  const fechamentosOrdenados = [...fechamentos].sort((a, b) => b.data.localeCompare(a.data))
  for (const f of fechamentosOrdenados) {
    const total = f.dinheiroCentavos + f.pixCentavos + f.cartaoCentavos
    linhas.push(
      [
        'Entrada (Fechamento)',
        dataBr(f.data),
        f.apenasTotal ? 'Fechamento (só total · caderno)' : 'Fechamento diário',
        f.apenasTotal ? '' : reaisCsv(f.dinheiroCentavos),
        f.apenasTotal ? '' : reaisCsv(f.pixCentavos),
        f.apenasTotal ? '' : reaisCsv(f.cartaoCentavos),
        reaisCsv(total),
      ].join(';'),
    )
  }

  const despesasOrdenadas = [...despesas].sort((a, b) => b.data.localeCompare(a.data))
  for (const d of despesasOrdenadas) {
    const tipo = d.origemContaId ? 'Saída (Conta paga)' : 'Saída (Despesa)'
    linhas.push(
      [
        tipo,
        d.apenasMes ? formatarMesCurto(d.data) : dataBr(d.data),
        escaparCelulaCsv(d.descricao),
        '',
        '',
        '',
        reaisCsv(d.valorCentavos),
      ].join(';'),
    )
  }

  // Prefixo BOM UTF-8 garante leitura correta de acentos no Excel em português.
  return `\uFEFF${linhas.join('\r\n')}\r\n`
}

export function nomeArquivoCsv(periodo: Periodo, hoje: string): string {
  if (periodo.inicio && periodo.fim) {
    if (periodo.inicio === periodo.fim) return `golfinho-relatorio-${periodo.inicio}.csv`
    return `golfinho-relatorio-${periodo.inicio}-a-${periodo.fim}.csv`
  }
  if (periodo.inicio) return `golfinho-relatorio-desde-${periodo.inicio}.csv`
  if (periodo.fim) return `golfinho-relatorio-ate-${periodo.fim}.csv`
  return `golfinho-relatorio-completo-${hoje}.csv`
}
