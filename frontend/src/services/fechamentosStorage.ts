import type { Fechamento } from '../types/fechamentos'
import { dataValida, somarCentavos } from '../utils/financeiro'

export function excluirFechamentoLocal(data: string): 'excluido' | 'nao-encontrado' {
  if (!dataValida(data)) throw new Error('Data inválida.')
  const chave = `golfinho:demo:fechamento:${data}`
  if (localStorage.getItem(chave) === null) return 'nao-encontrado'
  localStorage.removeItem(chave)
  return 'excluido'
}

export function salvarFechamentoLocal(fechamento: Fechamento) {
  if (!ehFechamento(fechamento)) throw new Error('Fechamento inválido.')
  const chave = `golfinho:demo:fechamento:${fechamento.data}`
  const existente = localStorage.getItem(chave)

  if (existente !== null) {
    return 'duplicado'
  }

  localStorage.setItem(chave, JSON.stringify(fechamento))

  return 'salvo'
}

function ehFechamento(valor: unknown): valor is Fechamento {
  if (typeof valor !== 'object' || valor === null) {
    return false
  }

  if (
    !('data' in valor) ||
    !('dinheiroCentavos' in valor) ||
    !('pixCentavos' in valor) ||
    !('cartaoCentavos' in valor)
  ) {
    return false
  }

  const valores = [valor.dinheiroCentavos, valor.pixCentavos, valor.cartaoCentavos]
  return (
    typeof valor.data === 'string' &&
    dataValida(valor.data) &&
    valores.every((centavos) => typeof centavos === 'number') &&
    somarCentavos(valores as number[]) !== null
  )
}

export function carregarFechamentos(): Fechamento[] {
  const fechamentos: Fechamento[] = []
  const prefixo = 'golfinho:demo:fechamento:'

  for (let indice = 0; indice < localStorage.length; indice++) {
    const chave = localStorage.key(indice)

    if (chave === null || !chave.startsWith(prefixo)) {
      continue
    }

    const texto = localStorage.getItem(chave)

    if (texto === null) {
      continue
    }

    try {
      const registro: unknown = JSON.parse(texto)

      if (ehFechamento(registro) && chave === `${prefixo}${registro.data}`) {
        fechamentos.push(registro)
      }
    } catch {
      continue
    }
  }

  return fechamentos.sort((a, b) => b.data.localeCompare(a.data))
}

export function atualizarFechamentoLocal(fechamento: Fechamento) {
  if (!ehFechamento(fechamento)) throw new Error('Fechamento inválido.')
  const chave = `golfinho:demo:fechamento:${fechamento.data}`

  if (localStorage.getItem(chave) === null) {
    return 'nao-encontrado'
  }

  localStorage.setItem(chave, JSON.stringify(fechamento))

  return 'atualizado'
}
