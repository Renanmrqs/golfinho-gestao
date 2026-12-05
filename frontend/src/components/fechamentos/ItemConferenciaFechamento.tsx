import { moeda, paraCentavos } from '../../utils/financeiro'

export type RascunhoFechamento = {
  chave: string
  selecionado: boolean
  apenasTotal: boolean
  data: string
  totalTexto: string
  dinheiroTexto: string
  pixTexto: string
  cartaoTexto: string
}

type ItemConferenciaFechamentoProps = {
  item: RascunhoFechamento
  jaExiste: boolean
  totalCalculado: number | null
  desabilitado: boolean
  onAtualizar: (chave: string, mudanca: Partial<RascunhoFechamento>) => void
  onAlterarData: (chave: string, novaData: string) => void
  onAlternarModo: (item: RascunhoFechamento) => void
}

export default function ItemConferenciaFechamento({
  item,
  jaExiste,
  totalCalculado,
  desabilitado,
  onAtualizar,
  onAlterarData,
  onAlternarModo,
}: ItemConferenciaFechamentoProps) {
  const totalReferencia = paraCentavos(item.totalTexto.trim())

  return (
    <li className="rounded-xl border border-slate-200 bg-white p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="checkbox"
            checked={item.selecionado}
            disabled={desabilitado}
            onChange={(e) => onAtualizar(item.chave, { selecionado: e.target.checked })}
            aria-label={`Selecionar fechamento de ${item.data}`}
            className="h-5 w-5 accent-teal-700"
          />
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
            Data
            <input
              type="date"
              value={item.data}
              disabled={desabilitado}
              onChange={(e) => onAlterarData(item.chave, e.target.value)}
              className="form-input mt-0 w-44 py-2 text-sm font-normal"
              aria-label="Data do fechamento lido"
            />
          </label>
          <span className="soft-badge">
            {item.apenasTotal ? 'Caderno · só total' : 'Detalhado'}
          </span>
          <button
            type="button"
            disabled={desabilitado}
            onClick={() => onAlternarModo(item)}
            className="text-xs font-bold text-ocean underline underline-offset-2 hover:text-teal-900"
          >
            {item.apenasTotal ? 'Detalhar Pix/Cartão/Dinheiro' : 'Usar só o total'}
          </button>
          {jaExiste && (
            <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900">
              Data já cadastrada
            </span>
          )}
        </div>

        {item.apenasTotal ? (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-muted">Total (R$)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={item.totalTexto}
              disabled={desabilitado}
              onChange={(e) => onAtualizar(item.chave, { totalTexto: e.target.value })}
              className="form-input tabular mt-0 w-36 py-2 text-sm"
              aria-label="Valor total em reais"
            />
          </div>
        ) : (
          <div className="w-full pt-1">
            <div className="grid gap-2.5 sm:grid-cols-3">
              <label className="text-xs font-bold text-slate-700">
                Dinheiro (R$)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={item.dinheiroTexto}
                  disabled={desabilitado}
                  onChange={(e) => onAtualizar(item.chave, { dinheiroTexto: e.target.value })}
                  placeholder="0,00"
                  className="form-input tabular mt-1 py-1.5 text-sm"
                  aria-label="Dinheiro lido"
                />
              </label>
              <label className="text-xs font-bold text-slate-700">
                Pix (R$)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={item.pixTexto}
                  disabled={desabilitado}
                  onChange={(e) => onAtualizar(item.chave, { pixTexto: e.target.value })}
                  placeholder="0,00"
                  className="form-input tabular mt-1 py-1.5 text-sm"
                  aria-label="Pix lido"
                />
              </label>
              <label className="text-xs font-bold text-slate-700">
                Cartão (R$)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={item.cartaoTexto}
                  disabled={desabilitado}
                  onChange={(e) => onAtualizar(item.chave, { cartaoTexto: e.target.value })}
                  placeholder="0,00"
                  className="form-input tabular mt-1 py-1.5 text-sm"
                  aria-label="Cartão lido"
                />
              </label>
            </div>
            <p className="mt-2 text-xs text-muted">
              {totalReferencia !== null && totalReferencia > 0
                ? `Total lido na foto: ${moeda(totalReferencia)} · `
                : ''}
              Soma preenchida:{' '}
              <strong className="tabular text-slate-800">
                {totalCalculado === null ? 'R$ 0,00' : moeda(totalCalculado)}
              </strong>{' '}
              (campos em branco contam como R$ 0,00).
            </p>
          </div>
        )}
      </div>
    </li>
  )
}
