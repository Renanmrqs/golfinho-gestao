import { useEffect, useRef } from 'react'
import type { Despesa } from '../../types/despesas'
import { formatarMesCurto } from '../../utils/datasLote'
import { moeda } from '../../utils/financeiro'

type Props = {
  despesa: Despesa
  erro: string
  excluindo?: boolean
  onCancelar: () => void
  onConfirmar: () => void
}

export default function ConfirmarExclusaoDespesa({
  despesa, erro, excluindo = false, onCancelar, onConfirmar,
}: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const cancelar = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const elemento = dialogo.current
    elemento?.showModal()
    cancelar.current?.focus()
    return () => elemento?.close()
  }, [])
  return (
    <dialog
      ref={dialogo}
      className="confirmation-dialog"
      aria-labelledby="excluir-despesa-titulo"
      onCancel={(event) => {
        event.preventDefault()
        if (!excluindo) onCancelar()
      }}
    >
      <h2 id="excluir-despesa-titulo">Excluir despesa?</h2>
      <p className="mt-3 break-words text-sm text-muted">
        {despesa.descricao} · {despesa.apenasMes ? formatarMesCurto(despesa.data) : despesa.data.split('-').reverse().join('/')} · {moeda(despesa.valorCentavos)}.
        A despesa será removida das despesas ativas.
      </p>
      {erro && <p role="alert" className="mt-4 text-red-700">{erro}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button ref={cancelar} type="button" className="secondary-button" disabled={excluindo} onClick={onCancelar}>
          Cancelar
        </button>
        <button type="button" className="danger-button" disabled={excluindo} onClick={onConfirmar}>
          {excluindo ? 'Excluindo...' : 'Excluir despesa'}
        </button>
      </div>
    </dialog>
  )
}
