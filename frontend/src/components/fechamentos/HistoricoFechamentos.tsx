import Icon from '../Icon'
import { useFiltroSessao } from '../../hooks/SessaoNavegacao'
import type { Fechamento } from '../../types/fechamentos'
import { dataValida, moeda } from '../../utils/financeiro'
import { textoAutoria } from '../../utils/historico'

type HistoricoFechamentosProps = {
  fechamentos: Fechamento[]
  mapaPerfis?: Record<string, string>
  onEditar: (fechamento: Fechamento) => void
  onExcluir: (fechamento: Fechamento) => void
  onCompartilhar: (fechamento: Fechamento) => void
}

export default function HistoricoFechamentos({
  fechamentos,
  mapaPerfis = {},
  onEditar,
  onExcluir,
  onCompartilhar,
}: HistoricoFechamentosProps) {
  const [inicio, setInicio] = useFiltroSessao('fechamentos.inicio', '')
  const [fim, setFim] = useFiltroSessao('fechamentos.fim', '')
  const periodoInvalido = Boolean(
    (inicio && !dataValida(inicio)) || (fim && !dataValida(fim)) || (inicio && fim && inicio > fim)
  )
  const filtrados = periodoInvalido ? [] : fechamentos.filter(
    (registro) => (!inicio || registro.data >= inicio) && (!fim || registro.data <= fim)
  )


  return (
    <>
      <div className="mt-8 border-t border-slate-200 pt-6">
        <h2>Histórico de fechamentos</h2>
        <div className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <label>De
            <input type="date" value={inicio} onChange={(event) => setInicio(event.target.value)} className="form-input" />
          </label>
          <label>Até
            <input type="date" value={fim} onChange={(event) => setFim(event.target.value)} className="form-input" />
          </label>
          <button type="button" className="secondary-button" onClick={() => { setInicio(''); setFim('') }}>Limpar filtros</button>
        </div>
        {periodoInvalido && <p role="alert" className="mt-3 text-red-700">Informe um período válido, com início anterior ou igual ao fim.</p>}
        <p role="status" className="mt-4 text-sm text-muted">Fechamentos encontrados: {filtrados.length}</p>
      </div>
      {filtrados.length === 0 ? (
        <p className="mt-4 text-muted">{fechamentos.length === 0 ? 'Nenhum fechamento registrado. Comece pelo formulário acima.' : 'Nenhum fechamento neste período.'}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {filtrados.map((fechamento) => {
            const totalCentavos =
              fechamento.dinheiroCentavos +
              fechamento.pixCentavos +
              fechamento.cartaoCentavos

            const autoria = textoAutoria(fechamento.criadoPorId, fechamento.atualizadoPorId, mapaPerfis)

            return (
              <li key={fechamento.id} className="rounded-lg border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3>{fechamento.data.split('-').reverse().join('/')}</h3>
                    {fechamento.apenasTotal && <span className="soft-badge">Caderno · só total</span>}
                  </div>
                  {autoria && <span className="text-xs font-medium text-muted">{autoria}</span>}
                </div>
                {fechamento.apenasTotal ? (
                  <p className="mt-2 text-xs text-muted">
                    Registrado apenas com o valor total do dia (sem separar Pix, Cartão e Dinheiro).
                  </p>
                ) : (
                  <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                    <div><dt className="text-muted">Dinheiro</dt><dd>{moeda(fechamento.dinheiroCentavos)}</dd></div>
                    <div><dt className="text-muted">Pix</dt><dd>{moeda(fechamento.pixCentavos)}</dd></div>
                    <div><dt className="text-muted">Cartão</dt><dd>{moeda(fechamento.cartaoCentavos)}</dd></div>
                  </dl>
                )}
                <p className="mt-3 font-semibold">
                  Total:{' '}
                  {(totalCentavos / 100).toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  })}
                </p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    className="secondary-button whatsapp-button-soft"
                    aria-label={`Enviar fechamento de ${fechamento.data.split('-').reverse().join('/')} no WhatsApp`}
                    onClick={() => onCompartilhar(fechamento)}
                  >
                    <Icon name="share" className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    aria-label={`Editar fechamento de ${fechamento.data.split('-').reverse().join('/')}`}
                    onClick={() => onEditar(fechamento)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="danger-button"
                    aria-label={`Excluir fechamento de ${fechamento.data.split('-').reverse().join('/')}`}
                    onClick={() => onExcluir(fechamento)}
                  >
                    Excluir
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

    </>
  )
}
