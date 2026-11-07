import type { DadosDespesa, Despesa } from '../types/despesas'
import { dataValida } from '../utils/financeiro'

const prefixo = 'golfinho:demo:despesa:'
const idValido = (id: string): boolean => /^[a-zA-Z0-9-]{1,64}$/.test(id)

function dadosValidos(valor: unknown): valor is DadosDespesa {
  if (typeof valor !== 'object' || valor === null) return false
  if (!('data' in valor) || !('descricao' in valor) || !('valorCentavos' in valor)) return false
  return typeof valor.data === 'string' && dataValida(valor.data)
    && typeof valor.descricao === 'string' && valor.descricao.trim().length > 0
    && valor.descricao.length <= 160
    && typeof valor.valorCentavos === 'number' && Number.isSafeInteger(valor.valorCentavos)
    && valor.valorCentavos >= 0
}

function ehDespesa(valor: unknown): valor is Despesa {
  return dadosValidos(valor) && 'id' in valor && typeof valor.id === 'string' && idValido(valor.id)
}

export function carregarDespesas(): Despesa[] {
  const despesas: Despesa[] = []
  for (let indice = 0; indice < localStorage.length; indice++) {
    const chave = localStorage.key(indice)
    if (!chave?.startsWith(prefixo)) continue
    const texto = localStorage.getItem(chave)
    if (texto === null) continue
    try {
      const registro: unknown = JSON.parse(texto)
      if (ehDespesa(registro) && chave === `${prefixo}${registro.id}`) despesas.push(registro)
    } catch {
      // Preserva registros malformados e continua lendo os demais.
      continue
    }
  }
  return despesas.sort((a, b) => b.data.localeCompare(a.data) || a.id.localeCompare(b.id))
}

export function salvarDespesaLocal(dados: DadosDespesa): Despesa {
  if (!dadosValidos(dados)) throw new Error('Despesa inválida.')
  const despesa: Despesa = { ...dados, descricao: dados.descricao.trim(), id: crypto.randomUUID() }
  const chave = `${prefixo}${despesa.id}`
  if (localStorage.getItem(chave) !== null) throw new Error('Identificador já utilizado.')
  localStorage.setItem(chave, JSON.stringify(despesa))
  return despesa
}

export function atualizarDespesaLocal(despesa: Despesa): 'atualizado' | 'nao-encontrado' {
  if (!ehDespesa(despesa)) throw new Error('Despesa inválida.')
  const chave = `${prefixo}${despesa.id}`
  if (localStorage.getItem(chave) === null) return 'nao-encontrado'
  localStorage.setItem(chave, JSON.stringify({ ...despesa, descricao: despesa.descricao.trim() }))
  return 'atualizado'
}
