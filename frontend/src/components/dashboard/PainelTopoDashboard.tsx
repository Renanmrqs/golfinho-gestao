import { useState } from 'react'
import Icon from '../Icon'
import LogoGolfinho from '../LogoGolfinho'
import { hojeBrasil } from '../../utils/contas'
import type { ComparativoDashboard } from '../../utils/evolucaoDashboard'
import { moeda } from '../../utils/financeiro'
import type { Periodo } from '../../utils/periodo'
import { periodoRapido } from '../../utils/periodo'
import type { ResumoDashboard } from '../../utils/resumoDashboard'

type PainelTopoDashboardProps = {
  nomePerfil: string
  periodo: Periodo
  periodoValido: boolean
  carregando: boolean
  resumo: ResumoDashboard
  comparativo: ComparativoDashboard | null
  quantidadeFechamentos: number
  valoresOcultos: boolean
  onAlternarOcultar: () => void
  onAlterarPeriodo: (periodo: Periodo) => void
  onOpenFechamentos: () => void
  onOpenDespesas: () => void
  onAbrirWifi: () => void
  onAcaoZap: () => void
  onAbrirMenu?: () => void
  zapDisponivel: boolean
}

function mesmoPeriodo(a: Periodo, b: Periodo): boolean {
  return a.inicio === b.inicio && a.fim === b.fim
}

function rotuloPeriodo(
  periodo: Periodo,
  hoje: string,
  atalhos: Record<'hoje' | 'ontem' | '7d' | 'mes' | 'mesAnterior', Periodo>,
): string {
  if (mesmoPeriodo(periodo, atalhos.hoje)) return 'Faturamento de hoje'
  if (mesmoPeriodo(periodo, atalhos.ontem)) return 'Faturamento de ontem'
  if (mesmoPeriodo(periodo, atalhos['7d'])) return 'Faturamento dos últimos 7 dias'
  if (mesmoPeriodo(periodo, atalhos.mes)) return 'Faturamento deste mês'
  if (mesmoPeriodo(periodo, atalhos.mesAnterior)) return 'Faturamento do mês anterior'
  if (!periodo.inicio && !periodo.fim) return 'Faturamento de todo o histórico'
  const ini = periodo.inicio ? periodo.inicio.split('-').reverse().join('/') : 'início'
  const fim = periodo.fim ? periodo.fim.split('-').reverse().join('/') : hoje.split('-').reverse().join('/')
  return `Faturamento de ${ini} até ${fim}`
}

export default function PainelTopoDashboard({
  nomePerfil,
  periodo,
  periodoValido,
  carregando,
  resumo,
  comparativo,
  quantidadeFechamentos,
  valoresOcultos,
  onAlternarOcultar,
  onAlterarPeriodo,
  onOpenFechamentos,
  onOpenDespesas,
  onAbrirWifi,
  onAcaoZap,
  onAbrirMenu,
  zapDisponivel,
}: PainelTopoDashboardProps) {
  const hoje = hojeBrasil()
  const atalhos = {
    hoje: periodoRapido('hoje', hoje),
    ontem: periodoRapido('ontem', hoje),
    '7d': periodoRapido('ultimos-7-dias', hoje),
    mes: periodoRapido('mes-atual', hoje),
    mesAnterior: periodoRapido('mes-anterior', hoje),
  }
  const semFiltro = periodo.inicio === '' && periodo.fim === ''
  const usaAtalhoPrincipal =
    mesmoPeriodo(periodo, atalhos.hoje) ||
    mesmoPeriodo(periodo, atalhos.ontem) ||
    mesmoPeriodo(periodo, atalhos['7d']) ||
    mesmoPeriodo(periodo, atalhos.mes)

  const [mostrarOutrasDatas, setMostrarOutrasDatas] = useState(!usaAtalhoPrincipal)
  const exibirOutrasDatas = mostrarOutrasDatas || !usaAtalhoPrincipal || !periodoValido

  const valorPrincipal = carregando
    ? 'Carregando…'
    : !periodoValido
      ? '—'
      : resumo.faturamentoCentavos === null
        ? 'Indisponível'
        : valoresOcultos
          ? 'R$ •••••'
          : moeda(resumo.faturamentoCentavos)

  const variacao = !carregando && periodoValido ? comparativo?.faturamento : null
  const percentual = variacao?.percentual ?? null
  const subiu = (variacao?.diferencaCentavos ?? 0) > 0
  const caiu = (variacao?.diferencaCentavos ?? 0) < 0

  return (
    <section
      className="-mx-5 overflow-hidden border-b border-slate-200/90 bg-white shadow-sm sm:-mx-9 lg:mx-0 lg:rounded-3xl lg:border"
      aria-label="Resumo principal da peixaria"
    >
      {/* Cabeçalho azul-marinho estilo banco digital */}
      <div className="bg-gradient-to-br from-[#0a2239] via-[#0e3252] to-[#134e6f] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-teal-300">
              <LogoGolfinho className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-teal-200">Peixaria Golfinho</p>
              <p className="text-base font-extrabold leading-tight">Olá, {nomePerfil}</p>
            </div>
          </div>

          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              onClick={onAlternarOcultar}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/20"
              aria-label={valoresOcultos ? 'Mostrar valores' : 'Ocultar valores'}
              title={valoresOcultos ? 'Mostrar valores' : 'Ocultar valores'}
            >
              <Icon name={valoresOcultos ? 'eyeOff' : 'eye'} className="h-5 w-5" />
            </button>
            {onAbrirMenu && (
              <button
                type="button"
                onClick={onAbrirMenu}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/20 lg:hidden"
                aria-label="Abrir menu"
                title="Menu"
              >
                <Icon name="menu" className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        {/* Pílulas de período */}
        <div
          className="no-print mt-5 flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Período do resumo"
        >
          {(
            [
              { id: 'hoje', label: 'Hoje', alvo: atalhos.hoje },
              { id: 'ontem', label: 'Ontem', alvo: atalhos.ontem },
              { id: '7d', label: '7 dias', alvo: atalhos['7d'] },
              { id: 'mes', label: 'Este mês', alvo: atalhos.mes },
            ] as const
          ).map((item) => {
            const ativo = mesmoPeriodo(periodo, item.alvo)
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={ativo}
                onClick={() => {
                  setMostrarOutrasDatas(false)
                  onAlterarPeriodo(item.alvo)
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  ativo
                    ? 'bg-white text-[#0a2239] shadow-sm'
                    : 'bg-white/14 text-slate-100 hover:bg-white/24'
                }`}
              >
                {item.label}
              </button>
            )
          })}
          <button
            type="button"
            aria-expanded={exibirOutrasDatas}
            onClick={() => setMostrarOutrasDatas((atual) => !atual)}
            className="rounded-full px-3 py-1.5 text-xs font-semibold text-teal-200 transition hover:bg-white/10"
          >
            {exibirOutrasDatas ? 'Fechar datas' : 'Outras datas'}
          </button>
        </div>

        {exibirOutrasDatas && (
          <div className="no-print mt-3 rounded-2xl bg-white/10 p-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onAlterarPeriodo(atalhos.mesAnterior)}
                className={`rounded-full px-3 py-1 font-semibold ${
                  mesmoPeriodo(periodo, atalhos.mesAnterior)
                    ? 'bg-white text-[#0a2239]'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                Mês anterior
              </button>
              <button
                type="button"
                onClick={() => onAlterarPeriodo({ inicio: '', fim: '' })}
                className={`rounded-full px-3 py-1 font-semibold ${
                  semFiltro ? 'bg-white text-[#0a2239]' : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                Todo o histórico
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="mb-1 block text-slate-200">De</span>
                <input
                  type="date"
                  value={periodo.inicio}
                  onChange={(e) => onAlterarPeriodo({ ...periodo, inicio: e.target.value })}
                  className="w-full rounded-lg border border-white/20 bg-white/95 px-2.5 py-1.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-slate-200">Até</span>
                <input
                  type="date"
                  value={periodo.fim}
                  onChange={(e) => onAlterarPeriodo({ ...periodo, fim: e.target.value })}
                  className="w-full rounded-lg border border-white/20 bg-white/95 px-2.5 py-1.5 text-sm font-semibold text-slate-900"
                />
              </label>
            </div>
            {!periodoValido && (
              <p role="alert" className="mt-2 font-semibold text-amber-200">
                A data inicial não pode ser maior que a data final.
              </p>
            )}
          </div>
        )}

        {/* Número principal */}
        <div className="mt-5">
          <p className="text-xs font-semibold text-slate-300">
            {rotuloPeriodo(periodo, hoje, atalhos)}
          </p>
          <p className="tabular mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {valorPrincipal}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold">
            {variacao && variacao.anteriorCentavos > 0 && percentual !== null && (
              <span className={subiu ? 'text-teal-300' : caiu ? 'text-amber-200' : 'text-slate-300'}>
                {subiu ? '▲' : caiu ? '▼' : '•'}{' '}
                {Math.abs(percentual).toLocaleString('pt-BR', {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
                % {comparativo?.rotulo}
              </span>
            )}
            {!carregando && periodoValido && resumo.faturamentoCentavos !== null && (
              <span className="text-slate-300">
                {variacao && variacao.anteriorCentavos > 0 && percentual !== null ? '· ' : ''}
                {quantidadeFechamentos}{' '}
                {quantidadeFechamentos === 1 ? 'dia lançado' : 'dias lançados'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Fileira de ações rápidas circulares */}
      <div className="no-print border-t border-slate-100 px-3 py-4 sm:px-6">
        <div className="grid grid-cols-4 gap-2 text-center">
          <button
            type="button"
            onClick={onOpenFechamentos}
            className="group flex flex-col items-center gap-1.5"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-600 text-white shadow-sm transition group-hover:bg-teal-700">
              <Icon name="plus" className="h-5 w-5" />
            </span>
            <span className="text-xs font-bold leading-tight text-slate-800">Fechar caixa</span>
          </button>

          <button
            type="button"
            disabled={!zapDisponivel}
            onClick={onAcaoZap}
            className="group flex flex-col items-center gap-1.5 disabled:opacity-50"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-800 transition group-hover:bg-slate-200">
              <Icon name="share" className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold leading-tight text-slate-700">Card Zap</span>
          </button>

          <button
            type="button"
            onClick={onAbrirWifi}
            className="group flex flex-col items-center gap-1.5"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-800 transition group-hover:bg-slate-200">
              <Icon name="wifi" className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold leading-tight text-slate-700">Wi-Fi</span>
          </button>

          <button
            type="button"
            onClick={onOpenDespesas}
            className="group flex flex-col items-center gap-1.5"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-800 transition group-hover:bg-slate-200">
              <Icon name="despesas" className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold leading-tight text-slate-700">Despesa</span>
          </button>
        </div>
      </div>
    </section>
  )
}
