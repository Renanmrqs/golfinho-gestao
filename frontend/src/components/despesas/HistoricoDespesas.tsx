import { useFiltroSessao } from '../../hooks/SessaoNavegacao'
import type { Despesa } from '../../types/despesas'
import { formatarMesCurto, formatarMesExtenso } from '../../utils/datasLote'
import { filtrarDespesasPorBusca } from '../../utils/exportacaoDashboard'
import { dataValida, moeda, somarCentavos } from '../../utils/financeiro'
import { textoAutoria } from '../../utils/historico'

type GrupoMesDespesa = {
  chave: string
  titulo: string
  totalCentavos: number | null
  itens: Despesa[]
}

function agruparDespesasPorMes(lista: Despesa[]): GrupoMesDespesa[] {
  const grupos = new Map<string, Despesa[]>()
  for (const item of lista) {
    const chave = item.data.slice(0, 7)
    const existente = grupos.get(chave)
    if (existente) {
      existente.push(item)
    } else {
      grupos.set(chave, [item])
    }
  }
  return Array.from(grupos.entries()).map(([chave, itens]) => ({
    chave,
    titulo: formatarMesExtenso(chave),
    totalCentavos: somarCentavos(itens.map((item) => item.valorCentavos)),
    itens,
  }))
}

type HistoricoDespesasProps = {
  despesas: Despesa[]
  mapaPerfis?: Record<string, string>
  onEditar: (despesa: Despesa) => void
  onOpenContas: (id: string) => void
  onExcluir: (despesa: Despesa) => void
}

export default function HistoricoDespesas({
  despesas,
  mapaPerfis = {},
  onEditar,
  onOpenContas,
  onExcluir,
}: HistoricoDespesasProps) {
  const [inicio, setInicio] = useFiltroSessao('despesas.inicio', '')
  const [fim, setFim] = useFiltroSessao('despesas.fim', '')
  const [busca, setBusca] = useFiltroSessao('despesas.busca', '')
  const periodoInvalido = Boolean(
    (inicio && !dataValida(inicio)) || (fim && !dataValida(fim)) || (inicio && fim && inicio > fim)
  )
  const porPeriodo = periodoInvalido ? [] : despesas.filter(
    (despesa) => (!inicio || despesa.data >= inicio) && (!fim || despesa.data <= fim)
  )
  const filtradas = filtrarDespesasPorBusca(porPeriodo, busca)
  const grupos = agruparDespesasPorMes(filtradas)
  const temFiltroAtivo = Boolean(inicio || fim || busca.trim())
  const total = somarCentavos(filtradas.map((despesa) => despesa.valorCentavos))

  return (
    <section className="card mt-5">
      <h2>Histórico de despesas</h2>
      <div className="mt-4 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_auto]">
        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor="despesas-busca">Buscar na descrição</label>
          <input
            id="despesas-busca"
            type="search"
            value={busca}
            placeholder="Ex.: gelo, embalagem, luz..."
            className="form-input"
            onChange={(event) => setBusca(event.target.value)}
          />
        </div>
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
        <button
          type="button"
          className="secondary-button"
          onClick={() => { setInicio(''); setFim(''); setBusca('') }}
        >
          Limpar filtros
        </button>
      </div>
      {periodoInvalido ? (
        <p role="alert" className="mt-4 text-red-700">Informe um período válido, com início anterior ou igual ao fim.</p>
      ) : (
        <>
          <div role="status" className="mt-5 flex flex-wrap justify-between gap-3 rounded-lg bg-slate-50 p-4 text-sm">
            <span>Despesas encontradas: {filtradas.length}</span>
            <strong>Total {temFiltroAtivo ? 'filtrado' : 'registrado'}: {total === null ? 'Limite excedido' : moeda(total)}</strong>
          </div>
          {total === null && <p role="alert" className="mt-3 text-red-700">O total excede o limite permitido. Consulte um período menor.</p>}
          {filtradas.length === 0 ? (
            <p className="mt-4 text-muted">{despesas.length === 0
              ? 'Nenhuma despesa registrada. Comece pelo formulário acima.'
              : 'Nenhuma despesa encontrada para os filtros informados.'}</p>
          ) : (
            <div className="mt-5 space-y-6">
              {grupos.map((grupo) => (
                <div key={grupo.chave}>
                  <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2">
                    <h3 className="text-xs font-extrabold tracking-wider text-slate-400 uppercase">
                      {grupo.titulo}
                    </h3>
                    <strong className="tabular text-xs font-extrabold text-slate-700">
                      {grupo.totalCentavos === null ? 'Limite excedido' : moeda(grupo.totalCentavos)}
                    </strong>
                  </div>
                  <ul className="divide-y divide-slate-200">
                    {grupo.itens.map((despesa) => {
                      const autoria = textoAutoria(despesa.criadoPorId, despesa.atualizadoPorId, mapaPerfis)
                      const textoData = despesa.apenasMes
                        ? formatarMesCurto(despesa.data)
                        : despesa.data.split('-').reverse().join('/')
                      return (
                        <li key={despesa.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                          <div className="min-w-0 flex-1 basis-40">
                            <h4 className="font-bold text-slate-900 break-words">{despesa.descricao}</h4>
                            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-muted">
                              <span>{textoData}</span>
                              {despesa.apenasMes && (
                                <span className="soft-badge text-[11px]">Só mês</span>
                              )}
                              {autoria && <span>· {autoria}</span>}
                            </p>
                            {despesa.origemContaId && <p className="mt-1 text-xs text-ocean">Pagamento vinculado a uma conta</p>}
                          </div>
                          <strong className="tabular">{moeda(despesa.valorCentavos)}</strong>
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
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}
