import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon'
import { useFiltroSessao } from '../hooks/SessaoNavegacao'
import AlertaContasDashboard from '../components/dashboard/AlertaContasDashboard'
import AcoesExportacaoDashboard from '../components/dashboard/AcoesExportacaoDashboard'
import EvolucaoDashboard from '../components/dashboard/EvolucaoDashboard'
import FiltroPeriodoDashboard from '../components/dashboard/FiltroPeriodoDashboard'
import IndicadoresDashboard from '../components/dashboard/IndicadoresDashboard'
import LancamentosRecentes from '../components/dashboard/LancamentosRecentes'
import ModalWifiLoja from '../components/dashboard/ModalWifiLoja'
import ModalCompartilharFechamento from '../components/fechamentos/ModalCompartilharFechamento'
import { listarContas } from '../services/contasApi'
import { listarFechamentos } from '../services/fechamentosApi'
import { listarDespesas } from '../services/despesasApi'
import type { ContaPagar } from '../types/contas'
import type { Fechamento } from '../types/fechamentos'
import type { Despesa } from '../types/despesas'
import { hojeBrasil } from '../utils/contas'
import { compararDashboardPeriodoAnterior, construirEvolucaoDashboard } from '../utils/evolucaoDashboard'
import { filtrarPeriodo, periodoRapido, periodoValido } from '../utils/periodo'
import type { Periodo } from '../utils/periodo'
import {
  resumirAlertaContas,
  resumirDashboard,
  resumirMeiosPagamento,
} from '../utils/resumoDashboard'

type DashboardProps = {
  nomePerfil: string
  mapaPerfis?: Record<string, string>
  onOpenFechamentos: () => void
  onOpenDespesas: () => void
  onOpenContas: () => void
  onEditarFechamento: (fechamento: Fechamento) => void
}

export default function Dashboard({
  nomePerfil,
  mapaPerfis = {},
  onOpenFechamentos,
  onOpenDespesas,
  onOpenContas,
  onEditarFechamento,
}: DashboardProps) {
  const [fechamentoVisualizado, setFechamentoVisualizado] = useState<Fechamento | null>(null)
  const [wifiAberto, setWifiAberto] = useState(false)
  const [fechamentos, setFechamentos] = useState<Fechamento[] | null>(null)
  const [despesas, setDespesas] = useState<Despesa[] | null>(null)
  const [contas, setContas] = useState<ContaPagar[] | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erroFechamentos, setErroFechamentos] = useState('')
  const [erroDespesas, setErroDespesas] = useState('')
  const requisicao = useRef(0)
  const [periodo, setPeriodo] = useFiltroSessao<Periodo>('dashboard.periodo', { inicio: '', fim: '' })
  const valido = periodoValido(periodo)
  const fechamentosFiltrados = fechamentos === null ? null : filtrarPeriodo(fechamentos, periodo)
  const despesasFiltradas = despesas === null ? null : filtrarPeriodo(despesas, periodo)
  const resumo = resumirDashboard(fechamentosFiltrados, despesasFiltradas)
  const meiosPagamento = resumirMeiosPagamento(fechamentosFiltrados)
  const comparativo = valido
    ? compararDashboardPeriodoAnterior(fechamentos, despesas, periodo, resumo)
    : null
  const evolucao = construirEvolucaoDashboard(fechamentosFiltrados, despesasFiltradas, periodo)
  const alertaContas = resumirAlertaContas(contas, hojeBrasil())
  const limiteExcedido = valido && (
    (fechamentos !== null && resumo.faturamentoCentavos === null)
    || (despesas !== null && resumo.despesasCentavos === null)
  )

  const carregar = useCallback(async (signal?: AbortSignal) => {
    const atual = ++requisicao.current
    setCarregando(true)

    const [resFechamentos, resDespesas, resContas] = await Promise.allSettled([
      listarFechamentos(undefined, signal),
      listarDespesas(undefined, signal),
      listarContas(signal),
    ])

    if (signal?.aborted || atual !== requisicao.current) return

    if (resFechamentos.status === 'fulfilled') {
      setFechamentos(resFechamentos.value)
      setErroFechamentos('')
    } else {
      setFechamentos(null)
      setErroFechamentos(
        resFechamentos.reason instanceof Error
          ? resFechamentos.reason.message
          : 'Não foi possível carregar os fechamentos.',
      )
    }

    if (resDespesas.status === 'fulfilled') {
      setDespesas(resDespesas.value)
      setErroDespesas('')
    } else {
      setDespesas(null)
      setErroDespesas(
        resDespesas.reason instanceof Error
          ? resDespesas.reason.message
          : 'Não foi possível carregar as despesas.',
      )
    }

    setContas(resContas.status === 'fulfilled' ? resContas.value : null)
    setCarregando(false)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void carregar(controller.signal)
    return () => controller.abort()
  }, [carregar])

  return (
    <>
      <section className="dashboard-hero mt-6" aria-label="Ações rápidas da peixaria">
        <div className="ocean-decoration" aria-hidden="true">
          <Icon name="wave" />
        </div>
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-xs font-extrabold tracking-widest text-teal-200 uppercase">
              Olá, {nomePerfil} · Rotina do dia
            </p>
            <h2 className="mt-1">O que você quer registrar agora?</h2>
            <p className="mt-2">
              Lance o fechamento conferido no caixa ou registre uma despesa em poucos toques.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="hero-primary-btn" onClick={onOpenFechamentos}>
              <Icon name="plus" /> Registrar fechamento
            </button>
            <button type="button" className="hero-secondary-btn" onClick={onOpenDespesas}>
              <Icon name="despesas" /> Nova despesa
            </button>
            <button type="button" className="hero-secondary-btn" onClick={() => setWifiAberto(true)}>
              <Icon name="wifi" /> Wi-Fi
            </button>
          </div>
        </div>
      </section>

      {!carregando && <AlertaContasDashboard alerta={alertaContas} onOpenContas={onOpenContas} />}

      <FiltroPeriodoDashboard periodo={periodo} valido={valido} onAlterar={setPeriodo} />

      <AcoesExportacaoDashboard
        periodo={periodo}
        periodoValido={valido}
        carregando={carregando}
        resumo={resumo}
        meiosPagamento={meiosPagamento}
        fechamentos={fechamentosFiltrados}
        despesas={despesasFiltradas}
      />

      <IndicadoresDashboard
        resumo={resumo}
        meiosPagamento={meiosPagamento}
        comparativo={comparativo}
        carregando={carregando}
        periodoValido={valido}
        quantidadeFechamentos={fechamentosFiltrados?.length ?? 0}
        quantidadeDespesas={despesasFiltradas?.length ?? 0}
      />

      <EvolucaoDashboard
        evolucao={evolucao}
        carregando={carregando}
        periodoValido={valido}
        onSelecionarUltimos7Dias={() => setPeriodo(periodoRapido('ultimos-7-dias', hojeBrasil()))}
      />

      {(erroFechamentos || erroDespesas) && (
        <div className="card mt-5">
          <p role="alert" className="text-red-700">{[erroFechamentos, erroDespesas].filter(Boolean).join(' ')}</p>
          <button type="button" className="secondary-button mt-3" onClick={() => void carregar()}>
            Tentar carregar novamente
          </button>
        </div>
      )}
      {limiteExcedido && (
        <p role="alert" className="mt-4 text-red-700">
          O acumulado excede o limite permitido. Selecione um período menor.
        </p>
      )}
      {valido && !carregando && (
        <LancamentosRecentes
          fechamentos={fechamentosFiltrados}
          despesas={despesasFiltradas}
          onVisualizarFechamento={setFechamentoVisualizado}
          onEditarFechamento={onEditarFechamento}
          onOpenDespesas={onOpenDespesas}
        />
      )}
      {fechamentoVisualizado && (
        <ModalCompartilharFechamento
          fechamento={fechamentoVisualizado}
          nomeAutor={
            fechamentoVisualizado.criadoPorId
              ? mapaPerfis[fechamentoVisualizado.criadoPorId]
              : undefined
          }
          titulo={`Fechamento de ${fechamentoVisualizado.data.split('-').reverse().join('/')}`}
          subtitulo="Confira o resumo do dia ou envie a imagem no WhatsApp."
          onFechar={() => setFechamentoVisualizado(null)}
        />
      )}
      {wifiAberto && <ModalWifiLoja onFechar={() => setWifiAberto(false)} />}
    </>
  )
}
