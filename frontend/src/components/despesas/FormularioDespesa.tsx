import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { DadosDespesa, Despesa } from '../../types/despesas'
import { dataValida, paraCentavos } from '../../utils/financeiro'
import Icon from '../Icon'
import { useFormularioProtegido } from '../../hooks/SessaoNavegacao'

type FormularioDespesaProps = {
  despesaInicial: Despesa | null
  salvando?: boolean
  onSalvar: (dados: DadosDespesa) => void
  onCancelar: () => void
}

export default function FormularioDespesa({
  despesaInicial, salvando = false, onSalvar, onCancelar,
}: FormularioDespesaProps) {
  const [data, setData] = useState(despesaInicial?.data ?? '')
  const [descricao, setDescricao] = useState(despesaInicial?.descricao ?? '')
  const [valor, setValor] = useState(despesaInicial
    ? `${Math.floor(despesaInicial.valorCentavos / 100)}.${String(despesaInicial.valorCentavos % 100).padStart(2, '0')}`
    : '')
  useFormularioProtegido([data, descricao, valor])
  const [erro, setErro] = useState('')
  const descricaoInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (despesaInicial) descricaoInput.current?.focus()
  }, [despesaInicial])

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (salvando) return
    const valorCentavos = paraCentavos(valor)
    if (!dataValida(data) || !descricao.trim() || descricao.length > 160 || valorCentavos === null) {
      setErro('Informe data válida, descrição de até 160 caracteres e valor não negativo com até duas casas decimais.')
      return
    }
    setErro('')
    onSalvar({ data, descricao: descricao.trim(), valorCentavos })
  }

  return (
    <section className="card mt-7">
      <span className="empty-icon"><Icon name="despesas" /></span>
      <h2>{despesaInicial ? 'Editar despesa' : 'Registrar despesa'}</h2>
      <p className="mt-2 text-sm text-muted">Informe um gasto por lançamento. É possível registrar várias despesas na mesma data.</p>
      <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={enviar}>
        <div>
          <label htmlFor="despesa-data">Data da despesa</label>
          <input id="despesa-data" type="date" required value={data} disabled={salvando}
            onChange={(event) => setData(event.target.value)} className="form-input" />
        </div>
        <div>
          <label htmlFor="despesa-valor">Valor (R$)</label>
          <input id="despesa-valor" type="number" min="0" step="0.01" required value={valor} disabled={salvando}
            onChange={(event) => setValor(event.target.value)} className="form-input" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="despesa-descricao">Descrição</label>
          <input ref={descricaoInput} id="despesa-descricao" type="text" maxLength={160}
            required value={descricao} disabled={salvando} placeholder="Ex.: compra de embalagens (exemplo fictício)"
            onChange={(event) => setDescricao(event.target.value)} className="form-input" />
        </div>
        {erro && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{erro}</p>}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" className="primary-button mt-0" disabled={salvando}>
            {salvando ? 'Salvando...' : despesaInicial ? 'Salvar alterações' : 'Salvar despesa'}
          </button>
          {despesaInicial && (
            <button type="button" className="secondary-button" disabled={salvando} onClick={onCancelar}>
              Cancelar edição
            </button>
          )}
        </div>
      </form>
    </section>
  )
}
