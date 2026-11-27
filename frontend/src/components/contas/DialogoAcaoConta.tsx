import { useEffect, useRef, useState } from 'react'
import type { ContaPagar } from '../../types/contas'
import { hojeBrasil } from '../../utils/contas'
import { moeda } from '../../utils/financeiro'

export type AcaoConta = { tipo: 'pagar' | 'desfazer' | 'excluir'; conta: ContaPagar }
type DialogoAcaoContaProps = {
  acao: AcaoConta
  erro: string
  executando?: boolean
  onConfirmar: (data: string) => void
  onCancelar: () => void
}

export default function DialogoAcaoConta({
  acao, erro, executando = false, onConfirmar, onCancelar,
}: DialogoAcaoContaProps) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const cancelar = useRef<HTMLButtonElement>(null)
  const [data, setData] = useState(hojeBrasil())
  const titulo = { pagar: 'Registrar pagamento', desfazer: 'Desfazer pagamento', excluir: 'Excluir conta' }[acao.tipo]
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
      aria-labelledby="acao-conta-titulo"
      aria-describedby="acao-conta-descricao"
      onCancel={(event) => {
        event.preventDefault()
        if (!executando) onCancelar()
      }}
    >
      <h2 id="acao-conta-titulo">{titulo}?</h2>
      <div id="acao-conta-descricao" className="mt-3 text-sm text-muted">
        <p className="break-words"><strong>{acao.conta.descricao}</strong> · {moeda(acao.conta.valorCentavos)}</p>
        <p className="mt-1">Vencimento: {acao.conta.vencimento.split('-').reverse().join('/')}</p>
        <p className="mt-3">{acao.tipo === 'pagar'
          ? 'O pagamento aparecerá automaticamente em Despesas. Não cadastre o mesmo gasto novamente.'
          : acao.tipo === 'desfazer'
            ? 'A conta voltará a ficar em aberto e a despesa vinculada sairá dos totais.'
            : 'A conta será removida das contas ativas.'}</p>
      </div>
      <form onSubmit={(event) => { event.preventDefault(); if (!executando) onConfirmar(data) }}>
        {acao.tipo === 'pagar' && (
          <div className="mt-4">
            <label htmlFor="conta-pagamento">Data do pagamento</label>
            <input id="conta-pagamento" type="date" className="form-input" required max={hojeBrasil()}
              disabled={executando} value={data} onChange={(event) => setData(event.target.value)} />
          </div>
        )}
        {erro && <p role="alert" className="mt-4 text-red-700">{erro}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button ref={cancelar} type="button" className="secondary-button" disabled={executando} onClick={onCancelar}>
            Cancelar
          </button>
          <button
            type="submit"
            disabled={executando}
            className={acao.tipo === 'pagar' ? 'secondary-button' : 'danger-button'}
          >
            {executando ? 'Processando...' : titulo}
          </button>
        </div>
      </form>
    </dialog>
  )
}
