import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { ContaPagar, DadosConta } from '../../types/contas'
import { dataValida, paraCentavos } from '../../utils/financeiro'
import Icon from '../Icon'
import { useFormularioProtegido } from '../../hooks/SessaoNavegacao'

type FormularioContaProps = {
  contaInicial: ContaPagar | null
  salvando?: boolean
  onSalvar: (dados: DadosConta) => void
  onCancelar: () => void
}

export default function FormularioConta({
  contaInicial, salvando = false, onSalvar, onCancelar,
}: FormularioContaProps) {
  const [descricao, setDescricao] = useState(contaInicial?.descricao ?? '')
  const [vencimento, setVencimento] = useState(contaInicial?.vencimento ?? '')
  const [valor, setValor] = useState(contaInicial
    ? `${Math.floor(contaInicial.valorCentavos / 100)}.${String(contaInicial.valorCentavos % 100).padStart(2, '0')}` : '')
  useFormularioProtegido([vencimento, descricao, valor])
  const [erro, setErro] = useState('')
  const descricaoInput = useRef<HTMLInputElement>(null)
  useEffect(() => { if (contaInicial) descricaoInput.current?.focus() }, [contaInicial])

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (salvando) return
    const valorCentavos = paraCentavos(valor)
    if (!descricao.trim() || descricao.length > 160 || !dataValida(vencimento) || valorCentavos === null) {
      setErro('Informe descrição de até 160 caracteres, vencimento válido e valor não negativo com até duas casas decimais.')
      return
    }
    setErro('')
    onSalvar({ descricao: descricao.trim(), vencimento, valorCentavos })
  }

  return (
    <section className="card mt-7">
      <span className="empty-icon"><Icon name="contas" /></span>
      <h2>{contaInicial ? 'Editar conta' : 'Registrar conta a pagar'}</h2>
      <p className="mt-2 text-sm text-muted">A conta só entra nas despesas quando você registra o pagamento.</p>
      <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={enviar}>
        <div className="sm:col-span-2">
          <label htmlFor="conta-descricao">Descrição</label>
          <input ref={descricaoInput} id="conta-descricao" className="form-input" required maxLength={160}
            disabled={salvando} value={descricao} onChange={(event) => setDescricao(event.target.value)}
            placeholder="Ex.: conta de energia (exemplo fictício)" />
        </div>
        <div>
          <label htmlFor="conta-vencimento">Vencimento</label>
          <input id="conta-vencimento" type="date" className="form-input" required disabled={salvando}
            value={vencimento} onChange={(event) => setVencimento(event.target.value)} />
        </div>
        <div>
          <label htmlFor="conta-valor">Valor (R$)</label>
          <input id="conta-valor" type="number" min="0" step="0.01" className="form-input" required
            disabled={salvando} value={valor} onChange={(event) => setValor(event.target.value)} />
        </div>
        {erro && <p role="alert" className="text-red-700 sm:col-span-2">{erro}</p>}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" className="primary-button" disabled={salvando}>
            {salvando ? 'Salvando...' : contaInicial ? 'Salvar alterações' : 'Salvar conta'}
          </button>
          {contaInicial && (
            <button type="button" className="secondary-button" disabled={salvando} onClick={onCancelar}>
              Cancelar edição
            </button>
          )}
        </div>
      </form>
    </section>
  )
}
