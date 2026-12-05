import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { DadosDespesa, Despesa } from '../../types/despesas'
import { anoMesValido, mesAtualIso } from '../../utils/datasLote'
import { dataValida, paraCentavos } from '../../utils/financeiro'
import Icon from '../Icon'
import { useFormularioProtegido } from '../../hooks/SessaoNavegacao'

type FormularioDespesaProps = {
  despesaInicial: Despesa | null
  mesPadrao?: string
  focarDescricao?: boolean
  salvando?: boolean
  onSalvar: (dados: DadosDespesa) => void
  onCancelar: () => void
}

export default function FormularioDespesa({
  despesaInicial,
  mesPadrao,
  focarDescricao = false,
  salvando = false,
  onSalvar,
  onCancelar,
}: FormularioDespesaProps) {
  const mesInicial = despesaInicial
    ? despesaInicial.data.slice(0, 7)
    : mesPadrao && anoMesValido(mesPadrao)
      ? mesPadrao
      : mesAtualIso()
  const [apenasMes, setApenasMes] = useState(
    despesaInicial ? Boolean(despesaInicial.apenasMes) : true,
  )
  const [mes, setMes] = useState(mesInicial)
  const [data, setData] = useState(despesaInicial?.data ?? `${mesInicial}-01`)
  const [descricao, setDescricao] = useState(despesaInicial?.descricao ?? '')
  const [valor, setValor] = useState(despesaInicial
    ? `${Math.floor(despesaInicial.valorCentavos / 100)}.${String(despesaInicial.valorCentavos % 100).padStart(2, '0')}`
    : '')
  useFormularioProtegido([apenasMes ? mes : data, descricao, valor])
  const [erro, setErro] = useState('')
  const descricaoInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (despesaInicial || focarDescricao) descricaoInput.current?.focus()
  }, [despesaInicial, focarDescricao])

  function alternarModoData() {
    if (apenasMes) {
      if (anoMesValido(mes) && !data.startsWith(mes)) {
        setData(`${mes}-01`)
      }
      setApenasMes(false)
    } else {
      if (dataValida(data)) {
        setMes(data.slice(0, 7))
      }
      setApenasMes(true)
    }
  }

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (salvando) return
    const dataFinal = apenasMes ? `${mes}-01` : data
    const valorCentavos = paraCentavos(valor)
    const dataOk = apenasMes ? anoMesValido(mes) && dataValida(dataFinal) : dataValida(dataFinal)
    if (!dataOk || !descricao.trim() || descricao.length > 160 || valorCentavos === null) {
      setErro('Informe mês/data válidos, descrição de até 160 caracteres e valor não negativo com até duas casas decimais.')
      return
    }
    setErro('')
    onSalvar({ data: dataFinal, apenasMes, descricao: descricao.trim(), valorCentavos })
  }

  return (
    <section className="card mt-7">
      <span className="empty-icon"><Icon name="despesas" /></span>
      <h2>{despesaInicial ? 'Editar despesa' : 'Registrar despesa'}</h2>
      <p className="mt-2 text-sm text-muted">
        Informe um gasto por lançamento. Por padrão basta escolher o mês — o mês fica mantido para lançar vários gastos em sequência.
      </p>
      <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={enviar}>
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="despesa-data">
              {apenasMes ? 'Mês da despesa' : 'Data da despesa'}
            </label>
            <button
              type="button"
              disabled={salvando}
              onClick={alternarModoData}
              className="text-xs font-semibold text-ocean underline underline-offset-2 hover:text-teal-900"
            >
              {apenasMes ? 'Informar dia exato' : 'Usar só o mês'}
            </button>
          </div>
          {apenasMes ? (
            <input
              id="despesa-data"
              type="month"
              required
              value={mes}
              disabled={salvando}
              onChange={(event) => setMes(event.target.value)}
              className="form-input"
            />
          ) : (
            <input
              id="despesa-data"
              type="date"
              required
              value={data}
              disabled={salvando}
              onChange={(event) => setData(event.target.value)}
              className="form-input"
            />
          )}
        </div>
        <div>
          <label htmlFor="despesa-valor">Valor (R$)</label>
          <input id="despesa-valor" type="number" min="0" step="0.01" required value={valor} disabled={salvando}
            onChange={(event) => setValor(event.target.value)} className="form-input" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="despesa-descricao">Descrição</label>
          <input ref={descricaoInput} id="despesa-descricao" type="text" maxLength={160}
            required value={descricao} disabled={salvando} placeholder="Ex.: gelo escama, embalagens, energia..."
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
