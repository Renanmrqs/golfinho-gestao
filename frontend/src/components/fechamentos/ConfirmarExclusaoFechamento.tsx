import { useEffect, useRef } from 'react'
import type { Fechamento } from '../../types/fechamentos'
import { moeda } from '../../utils/financeiro'

type ConfirmarExclusaoFechamentoProps = {
  fechamento: Fechamento
  erro: string
  excluindo?: boolean
  onCancelar: () => void
  onConfirmar: () => void
}

export default function ConfirmarExclusaoFechamento({
  fechamento, erro, excluindo = false, onCancelar, onConfirmar,
}: ConfirmarExclusaoFechamentoProps) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const cancelar = useRef<HTMLButtonElement>(null)
  const data = fechamento.data.split('-').reverse().join('/')
  const total = fechamento.dinheiroCentavos + fechamento.pixCentavos + fechamento.cartaoCentavos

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
      aria-labelledby="exclusao-titulo"
      aria-describedby="exclusao-descricao"
      onCancel={(event) => {
        event.preventDefault()
        if (!excluindo) onCancelar()
      }}
    >
      <h2 id="exclusao-titulo">Excluir fechamento?</h2>
      <p id="exclusao-descricao" className="mt-3 text-sm text-muted">
        O fechamento de <strong>{data}</strong>, no total de <strong>{moeda(total)}</strong>,
        será removido dos fechamentos ativos.
      </p>
      {erro && <p role="alert" className="mt-4 text-sm text-red-700">{erro}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button
          ref={cancelar}
          type="button"
          className="secondary-button"
          disabled={excluindo}
          onClick={onCancelar}
        >
          Cancelar
        </button>
        <button
          type="button"
          className="danger-button"
          disabled={excluindo}
          onClick={onConfirmar}
        >
          {excluindo ? 'Excluindo...' : 'Excluir fechamento'}
        </button>
      </div>
    </dialog>
  )
}
