import { useFiltroSessao } from '../../hooks/SessaoNavegacao'
import type { Despesa } from '../../types/despesas'
import { dataValida, moeda, somarCentavos } from '../../utils/financeiro'

type HistoricoDespesasProps = {
  despesas: Despesa[]
  onEditar: (despesa: Despesa) => void
  onOpenContas: (id: string) => void
  onExcluir: (despesa: Despesa) => void
}

export default function HistoricoDespesas({ despesas, onEditar, onOpenContas, onExcluir }: HistoricoDespesasProps) {
  const [inicio, setInicio] = useFiltroSessao('despesas.inicio', '')
  const [fim, setFim] = useFiltroSessao('despesas.fim', '')
  const periodoInvalido = Boolean(
    (inicio && !dataValida(inicio)) || (fim && !dataValida(fim)) || (inicio && fim && inicio > fim)
  )
  const filtradas = periodoInvalido ? [] : despesas.filter(
    (despesa) => (!inicio || despesa.data >= inicio) && (!fim || despesa.data <= fim)
  )
  const total = somarCentavos(filtradas.map((despesa) => despesa.valorCentavos))

  return (
    <section className="card mt-5">
      <h2>Histórico de despesas</h2>
      <div className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <div>
          <label htmlFor="despesas-inicio">De</label>
          <input id="despesas-inicio" type="date" value={inicio} className="form-input"
            onChange={(event) => setInicio(event.target.value)} />
        </div>
        <div>
          <label htmlFor="despesas-fim">Até</label>
          <input id="despesas-fim" type="date" value={fim} className="form-input"
            onChange={(event) => setFim(event.target.value)} />
        </div>
        <button type="button" className="secondary-button" onClick={() => { setInicio(''); setFim('') }}>
          Limpar filtros
        </button>
      </div>
      {periodoInvalido ? (
        <p role="alert" className="mt-4 text-red-700">Informe um período válido, com início anterior ou igual ao fim.</p>
      ) : (
        <>
          <div role="status" className="mt-5 flex flex-wrap justify-between gap-3 rounded-lg bg-slate-50 p-4 text-sm">
            <span>Despesas encontradas: {filtradas.length}</span>
            <strong>Total {inicio || fim ? 'do período' : 'registrado'}: {total === null ? 'Limite excedido' : moeda(total)}</strong>
          </div>
          {total === null && <p role="alert" className="mt-3 text-red-700">O total excede o limite permitido. Consulte um período menor.</p>}
          {filtradas.length === 0 ? (
            <p className="mt-4 text-muted">{despesas.length === 0
              ? 'Nenhuma despesa registrada. Comece pelo formulário acima.'
              : 'Nenhuma despesa neste período.'}</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-200">
              {filtradas.map((despesa) => (
                <li key={despesa.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0 flex-1 basis-40">
                    <h3 className="break-words">{despesa.descricao}</h3>
                    <p className="mt-1 text-sm text-muted">{despesa.data.split('-').reverse().join('/')}</p>
                    {despesa.origemContaId && <p className="mt-1 text-xs text-ocean">Pagamento vinculado a uma conta</p>}
                  </div>
                  <strong>{moeda(despesa.valorCentavos)}</strong>
                  <button type="button" className="secondary-button"
                    onClick={() => despesa.origemContaId ? onOpenContas(despesa.origemContaId) : onEditar(despesa)}
                    aria-label={`${despesa.origemContaId ? 'Gerenciar conta de' : 'Editar despesa'} ${despesa.descricao}`}>
                    {despesa.origemContaId ? 'Gerenciar conta' : 'Editar'}
                  </button>
                  {!despesa.origemContaId && (
                    <button type="button" className="danger-button" onClick={() => onExcluir(despesa)}
                      aria-label={`Excluir despesa ${despesa.descricao}`}>Excluir</button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
