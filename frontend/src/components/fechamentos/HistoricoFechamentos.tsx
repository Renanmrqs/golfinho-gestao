import { useState } from 'react'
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
  onVisualizar: (fechamento: Fechamento) => void
  onCompartilhar: (fechamento: Fechamento) => void
}

export default function HistoricoFechamentos({
  fechamentos,
  mapaPerfis = {},
  onEditar,
  onExcluir,
  onVisualizar,
  onCompartilhar,
}: HistoricoFechamentosProps) {
  const [inicio, setInicio] = useFiltroSessao('fechamentos.inicio', '')
  const [fim, setFim] = useFiltroSessao('fechamentos.fim', '')
  const temFiltroAtivo = Boolean(inicio || fim)
  const [mostrarFiltros, setMostrarFiltros] = useState(temFiltroAtivo)

  const periodoInvalido = Boolean(
    (inicio && !dataValida(inicio)) || (fim && !dataValida(fim)) || (inicio && fim && inicio > fim),
  )
  const filtrados = periodoInvalido
    ? []
    : fechamentos.filter(
        (registro) => (!inicio || registro.data >= inicio) && (!fim || registro.data <= fim),
      )

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2>Histórico de fechamentos</h2>
          <p role="status" className="mt-0.5 text-xs font-medium text-muted">
            {filtrados.length === 1
              ? '1 fechamento encontrado'
              : `${filtrados.length} fechamentos encontrados`}
          </p>
        </div>
        <button
          type="button"
          className="text-sm font-semibold text-ocean underline-offset-2 hover:underline"
          aria-expanded={mostrarFiltros}
          onClick={() => setMostrarFiltros((atual) => !atual)}
        >
          {mostrarFiltros ? 'Ocultar filtro' : temFiltroAtivo ? 'Filtro ativo' : 'Filtrar por data'}
        </button>
      </div>

      {mostrarFiltros && (
        <div className="mt-4 rounded-xl bg-slate-50 p-3.5">
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <label>
              De
              <input
                type="date"
                value={inicio}
                onChange={(event) => setInicio(event.target.value)}
                className="form-input"
              />
            </label>
            <label>
              Até
              <input
                type="date"
                value={fim}
                onChange={(event) => setFim(event.target.value)}
                className="form-input"
              />
            </label>
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setInicio('')
                setFim('')
              }}
            >
              Limpar
            </button>
          </div>
          {periodoInvalido && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              Informe um período válido, com início anterior ou igual ao fim.
            </p>
          )}
        </div>
      )}

      {filtrados.length === 0 ? (
        <p className="mt-5 text-sm text-muted">
          {fechamentos.length === 0
            ? 'Nenhum fechamento registrado ainda. Tire uma foto acima para começar.'
            : 'Nenhum fechamento neste período.'}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-200/80">
          {filtrados.map((fechamento) => {
            const totalCentavos =
              fechamento.dinheiroCentavos +
              fechamento.pixCentavos +
              fechamento.cartaoCentavos
            const dataBr = fechamento.data.split('-').reverse().join('/')
            const autoria = textoAutoria(
              fechamento.criadoPorId,
              fechamento.atualizadoPorId,
              mapaPerfis,
            )

            return (
              <li key={fechamento.id} className="py-4 first:pt-2 last:pb-0">
                <button
                  type="button"
                  className="-mx-2 block w-[calc(100%+16px)] rounded-xl px-2 py-1.5 text-left transition hover:bg-slate-50"
                  aria-label={`Ver comprovante do fechamento de ${dataBr}`}
                  onClick={() => onVisualizar(fechamento)}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-navy">{dataBr}</h3>
                      {fechamento.apenasTotal && (
                        <span className="soft-badge">Caderno · só total</span>
                      )}
                    </div>
                    <p className="tabular text-lg font-extrabold text-navy">
                      {moeda(totalCentavos)}
                    </p>
                  </div>

                  {fechamento.apenasTotal ? (
                    <p className="mt-1 text-xs text-muted">
                      Somente valor total (caderno){autoria ? ` · ${autoria}` : ''}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-sm text-muted tabular">
                      Pix <strong className="font-semibold text-slate-800">{moeda(fechamento.pixCentavos)}</strong>
                      {' · '}
                      Cartão <strong className="font-semibold text-slate-800">{moeda(fechamento.cartaoCentavos)}</strong>
                      {' · '}
                      Dinheiro <strong className="font-semibold text-slate-800">{moeda(fechamento.dinheiroCentavos)}</strong>
                    </p>
                  )}

                  {!fechamento.apenasTotal && autoria && (
                    <p className="mt-1 text-xs text-muted">{autoria}</p>
                  )}
                </button>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    className="secondary-button whatsapp-button-soft"
                    style={{ minHeight: '40px', padding: '7px 14px', fontSize: '14px' }}
                    aria-label={`Enviar fechamento de ${dataBr} no WhatsApp`}
                    onClick={() => onCompartilhar(fechamento)}
                  >
                    <Icon name="share" className="h-4 w-4" />
                    <span>WhatsApp</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="rounded-lg px-2.5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-navy"
                      aria-label={`Editar fechamento de ${dataBr}`}
                      onClick={() => onEditar(fechamento)}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="rounded-lg px-2.5 py-2 text-sm font-semibold text-rose-700/85 hover:bg-rose-50 hover:text-rose-800"
                      aria-label={`Excluir fechamento de ${dataBr}`}
                      onClick={() => onExcluir(fechamento)}
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
