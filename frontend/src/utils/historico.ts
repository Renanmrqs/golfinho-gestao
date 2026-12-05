import type { ItemHistorico } from '../types/historico'
import { formatarMesCurto } from './datasLote'
import { moeda } from './financeiro'

export function textoAutoria(
  criadoPorId: string | undefined,
  atualizadoPorId: string | undefined,
  mapaPerfis: Readonly<Record<string, string>>,
): string | null {
  const criador = criadoPorId ? mapaPerfis[criadoPorId] : undefined
  const editor = atualizadoPorId ? mapaPerfis[atualizadoPorId] : undefined
  if (!criador && !editor) return null
  if (criador && editor && criador !== editor) {
    return `Por ${criador} · editado por ${editor}`
  }
  return `Por ${criador ?? editor}`
}

function dataIsoBr(valor: unknown): string {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(valor)) return 'data não informada'
  return valor.slice(0, 10).split('-').reverse().join('/')
}

function valorMoedaSeguro(valor: unknown): string {
  return typeof valor === 'number' && Number.isSafeInteger(valor) ? moeda(valor) : '—'
}

export function formatarDataHoraBr(iso: string): string {
  const data = new Date(iso)
  if (!Number.isFinite(data.getTime())) return iso
  return data.toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function resumirEventoHistorico(evento: ItemHistorico): {
  titulo: string
  detalhe: string
  etiquetaAcao: string
} {
  const etiquetas: Record<string, string> = {
    criar: 'Criado',
    editar: 'Editado',
    excluir: 'Excluído',
    pagar: 'Pago',
    desfazer_pagamento: 'Pagamento desfeito',
  }
  const etiquetaAcao = etiquetas[evento.acao] ?? evento.acao
  const { antes, depois } = evento

  if (evento.modulo === 'fechamentos') {
    const data = dataIsoBr(depois.data)
    const totalDepois = valorMoedaSeguro(depois.total_centavos)
    if (evento.acao === 'editar' && antes) {
      const dataAntes = dataIsoBr(antes.data)
      const totalAntes = valorMoedaSeguro(antes.total_centavos)
      const mudouData = dataAntes !== data ? `Data ${dataAntes} → ${data} · ` : ''
      const trechoTotal =
        totalAntes !== totalDepois
          ? `Total ${totalAntes} → ${totalDepois}`
          : `Total mantido em ${totalDepois}`
      const antesSoTotal = antes.apenas_total === true
      const depoisSoTotal = depois.apenas_total === true
      const mudouModo =
        antesSoTotal !== depoisSoTotal
          ? depoisSoTotal
            ? ' · alterado para só total (caderno)'
            : ' · detalhado em Dinheiro/Pix/Cartão'
          : ''
      return {
        titulo: `Fechamento de ${data}`,
        detalhe: `${mudouData}${trechoTotal}${mudouModo}`,
        etiquetaAcao,
      }
    }
    if (evento.acao === 'excluir') {
      return {
        titulo: `Fechamento de ${data}`,
        detalhe: `Registro removido dos totais (era ${totalDepois})`,
        etiquetaAcao,
      }
    }
    const origem = depois.apenas_total === true ? ' (só total · caderno)' : ''
    return {
      titulo: `Fechamento de ${data}`,
      detalhe: `Total registrado: ${totalDepois}${origem}`,
      etiquetaAcao,
    }
  }

  if (evento.modulo === 'despesas') {
    const descDepois = typeof depois.descricao === 'string' ? depois.descricao : 'Despesa'
    const dataDepois =
      depois.apenas_mes === true && typeof depois.data === 'string'
        ? `${formatarMesCurto(depois.data)} (só mês)`
        : dataIsoBr(depois.data)
    const valorDepois = valorMoedaSeguro(depois.valor_centavos)
    if (evento.acao === 'editar' && antes) {
      const valorAntes = valorMoedaSeguro(antes.valor_centavos)
      const descAntes = typeof antes.descricao === 'string' ? antes.descricao : descDepois
      const mudouNome = descAntes !== descDepois ? ` ("${descAntes}" → "${descDepois}")` : ''
      return {
        titulo: `Despesa: ${descDepois}`,
        detalhe: `${dataDepois} · ${valorAntes} → ${valorDepois}${mudouNome}`,
        etiquetaAcao,
      }
    }
    return {
      titulo: `Despesa: ${descDepois}`,
      detalhe: `${dataDepois} · ${valorDepois}`,
      etiquetaAcao,
    }
  }

  const descConta = typeof depois.descricao === 'string' ? depois.descricao : 'Conta a pagar'
  const vencimento = dataIsoBr(depois.vencimento)
  const valorConta = valorMoedaSeguro(depois.valor_centavos)
  if (evento.acao === 'pagar') {
    return {
      titulo: `Conta: ${descConta}`,
      detalhe: `Baixa registrada em ${dataIsoBr(depois.pago_em_data)} · ${valorConta}`,
      etiquetaAcao,
    }
  }
  if (evento.acao === 'desfazer_pagamento') {
    return {
      titulo: `Conta: ${descConta}`,
      detalhe: `Voltou para aberto (vencimento ${vencimento} · ${valorConta})`,
      etiquetaAcao,
    }
  }
  if (evento.acao === 'editar' && antes) {
    return {
      titulo: `Conta: ${descConta}`,
      detalhe: `Vencimento ${vencimento} · ${valorMoedaSeguro(antes.valor_centavos)} → ${valorConta}`,
      etiquetaAcao,
    }
  }
  return {
    titulo: `Conta: ${descConta}`,
    detalhe: `Vencimento ${vencimento} · ${valorConta}`,
    etiquetaAcao,
  }
}
