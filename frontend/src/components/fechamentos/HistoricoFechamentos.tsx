import { useState } from 'react'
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

const MESES_EXTENSO = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

function infoData(iso: string): { dia: string; semana: string; anoMes: string; tituloMes: string } {
  const [ano, mes, dia] = iso.split('-')
  const idxMes = Math.max(0, Math.min(11, Number(mes) - 1))
  const dt = new Date(`${iso}T12:00:00Z`)
  return {
    dia,
    semana: DIAS_CURTOS[dt.getUTCDay()] ?? '',
    anoMes: `${ano}-${mes}`,
    tituloMes: `${MESES_EXTENSO[idxMes]} ${ano}`,
  }
}

type GrupoMes = {
  chave: string
  titulo: string
  totalCentavos: number
  itens: Fechamento[]
}

function agruparPorMes(lista: Fechamento[]): GrupoMes[] {
  const grupos = new Map<string, GrupoMes>()
  for (const item of lista) {
    const info = infoData(item.data)
    const total = item.dinheiroCentavos + item.pixCentavos + item.cartaoCentavos
    const existente = grupos.get(info.anoMes)
    if (existente) {
      existente.itens.push(item)
      existente.totalCentavos += total
    } else {
      grupos.set(info.anoMes, {
        chave: info.anoMes,
        titulo: info.tituloMes,
        totalCentavos: total,
        itens: [item],
      })
    }
  }
  return Array.from(grupos.values())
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

  const grupos = agruparPorMes(filtrados)
  const totalPorData = new Map<string, number>(
    fechamentos.map((f) => [f.data, f.dinheiroCentavos + f.pixCentavos + f.cartaoCentavos]),
  )

  function comparativoAnoAnterior(iso: string, totalAtual: number, semanaAtual: string) {
    const [anoStr, mes, dia] = iso.split('-')
    const dataAnterior = `${Number(anoStr) - 1}-${mes}-${dia}`
    if (!dataValida(dataAnterior)) return null
    const totalAnterior = totalPorData.get(dataAnterior)
    if (totalAnterior === undefined || totalAnterior <= 0) return null
    const variacao = Math.round(((totalAtual - totalAnterior) / totalAnterior) * 100)
    const semanaAnterior = infoData(dataAnterior).semana
    const anoCurto = String(Number(anoStr) - 1).slice(-2)
    const sufixoSemana = semanaAnterior !== semanaAtual ? ` · ${semanaAnterior}` : ''
    return {
      positivo: variacao >= 0,
      texto: `${variacao >= 0 ? '↗ +' : '↘ '}${variacao}% vs ${dia}/${mes}/${anoCurto}${sufixoSemana}`,
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2>Histórico de fechamentos</h2>
          <p role="status" className="mt-0.5 text-xs font-medium text-muted">
            {filtrados.length === 1
              ? '1 dia registrado'
              : `${filtrados.length} dias registrados`}
          </p>
        </div>
        <button
          type="button"
          className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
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
        <div className="mt-5 space-y-6">
          {grupos.map((grupo) => (
            <div key={grupo.chave}>
              <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-xs font-extrabold tracking-wider text-slate-400 uppercase">
                  {grupo.titulo}
                </h3>
                <span className="tabular text-xs font-semibold text-slate-500">
                  {grupo.itens.length} {grupo.itens.length === 1 ? 'dia' : 'dias'} · Total{' '}
                  <strong className="text-slate-800">{moeda(grupo.totalCentavos)}</strong>
                </span>
              </div>

              <ul className="space-y-2.5">
                {grupo.itens.map((fechamento) => {
                  const totalCentavos =
                    fechamento.dinheiroCentavos +
                    fechamento.pixCentavos +
                    fechamento.cartaoCentavos
                  const dataBr = fechamento.data.split('-').reverse().join('/')
                  const { dia, semana } = infoData(fechamento.data)
                  const seloYoy = comparativoAnoAnterior(fechamento.data, totalCentavos, semana)
                  const autoria = textoAutoria(
                    fechamento.criadoPorId,
                    fechamento.atualizadoPorId,
                    mapaPerfis,
                  )

                  return (
                    <li
                      key={fechamento.id}
                      className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 transition hover:bg-slate-100/70"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                          aria-label={`Ver comprovante do fechamento de ${dataBr}`}
                          onClick={() => onVisualizar(fechamento)}
                        >
                          <span
                            className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl leading-none ${
                              fechamento.apenasTotal
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-[#0a2239] text-white'
                            }`}
                          >
                            <span className="text-sm font-extrabold">{dia}</span>
                            <span
                              className={`mt-0.5 text-[10px] font-bold uppercase ${
                                fechamento.apenasTotal ? 'text-amber-800' : 'text-teal-300'
                              }`}
                            >
                              {semana}
                            </span>
                          </span>
                          <div className="min-w-0">
                            <p className="tabular text-base font-extrabold text-slate-900">
                              {moeda(totalCentavos)}
                            </p>
                            {seloYoy && (
                              <span
                                className={`mt-0.5 inline-block tabular rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                                  seloYoy.positivo
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-amber-200 bg-amber-50 text-amber-800'
                                }`}
                              >
                                {seloYoy.texto}
                              </span>
                            )}
                            <p className="truncate text-xs text-slate-500">
                              {fechamento.apenasTotal
                                ? `Caderno · só o total${autoria ? ` · ${autoria}` : ''}`
                                : autoria || dataBr}
                            </p>
                            {fechamento.observacao && (
                              <p className="mt-0.5 truncate text-xs font-medium text-teal-800">
                                Nota: {fechamento.observacao}
                              </p>
                            )}
                          </div>
                        </button>

                        <button
                          type="button"
                          className="shrink-0 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-200"
                          aria-label={`Enviar fechamento de ${dataBr} no WhatsApp`}
                          onClick={() => onCompartilhar(fechamento)}
                        >
                          Zap ↗
                        </button>
                      </div>

                      {!fechamento.apenasTotal && (
                        <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-slate-200/70 pt-2 text-xs text-slate-600 tabular">
                          <span>
                            Pix{' '}
                            <strong className="block font-bold text-slate-900">
                              {moeda(fechamento.pixCentavos)}
                            </strong>
                          </span>
                          <span>
                            Cartão{' '}
                            <strong className="block font-bold text-slate-900">
                              {moeda(fechamento.cartaoCentavos)}
                            </strong>
                          </span>
                          <span>
                            Dinheiro{' '}
                            <strong className="block font-bold text-slate-900">
                              {moeda(fechamento.dinheiroCentavos)}
                            </strong>
                          </span>
                        </div>
                      )}

                      <div className="mt-2 flex items-center justify-end gap-3 border-t border-slate-200/50 pt-1.5">
                        <button
                          type="button"
                          className="text-xs font-semibold text-slate-600 hover:text-navy hover:underline"
                          aria-label={`Editar fechamento de ${dataBr}`}
                          onClick={() => onEditar(fechamento)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="text-xs font-semibold text-red-700 hover:underline"
                          aria-label={`Excluir fechamento de ${dataBr}`}
                          onClick={() => onExcluir(fechamento)}
                        >
                          Excluir
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
