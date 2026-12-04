import { useCallback, useEffect, useRef, useState } from 'react'
import { useFiltroSessao } from '../hooks/SessaoNavegacao'
import AlertaContasDashboard from '../components/dashboard/AlertaContasDashboard'
import AcoesExportacaoDashboard from '../components/dashboard/AcoesExportacaoDashboard'
import IndicadoresDashboard from '../components/dashboard/IndicadoresDashboard'
import LancamentosRecentes from '../components/dashboard/LancamentosRecentes'
import ModalCompartilharPeriodo from '../components/dashboard/ModalCompartilharPeriodo'
import ModalWifiLoja from '../components/dashboard/ModalWifiLoja'
import PainelTopoDashboard from '../components/dashboard/PainelTopoDashboard'
import ResumoFrasesDashboard from '../components/dashboard/ResumoFrasesDashboard'
import ModalCompartilharFechamento from '../components/fechamentos/ModalCompartilharFechamento'
import { listarContas } from '../services/contasApi'
import { listarFechamentos } from '../services/fechamentosApi'
import { listarDespesas } from '../services/despesasApi'
import type { ContaPagar } from '../types/contas'
import type { Fechamento } from '../types/fechamentos'
import type { Despesa } from '../types/despesas'
import { hojeBrasil } from '../utils/contas'
import { compararDashboardPeriodoAnterior, construirEvolucaoDashboard } from '../utils/evolucaoDashboard'
import { gerarTextoResumoWhatsapp } from '../utils/exportacaoDashboard'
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
  onAbrirMenu?: () => void
}

export default function Dashboard({
  nomePerfil,
  mapaPerfis = {},
  onOpenFechamentos,
  onOpenDespesas,
  onOpenContas,
  onEditarFechamento,
  onAbrirMenu,
}: DashboardProps) {
  const [fechamentoVisualizado, setFechamentoVisualizado] = useState<Fechamento | null>(null)
  const [cardPeriodoAberto, setCardPeriodoAberto] = useState(false)
  const [wifiAberto, setWifiAberto] = useState(false)
  const [valoresOcultos, setValoresOcultos] = useState(false)
  const [fechamentos, setFechamentos] = useState<Fechamento[] | null>(null)
  const [despesas, setDespesas] = useState<Despesa[] | null>(null)
  const [contas, setContas] = useState<ContaPagar[] | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erroFechamentos, setErroFechamentos] = useState('')
  const [erroDespesas, setErroDespesas] = useState('')
  const requisicao = useRef(0)
  const [periodo, setPeriodo] = useFiltroSessao<Periodo>(
    'dashboard.periodo',
    periodoRapido('mes-atual', hojeBrasil()),
  )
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
  const limiteExcedido =
    valido &&
    ((fechamentos !== null && resumo.faturamentoCentavos === null) ||
      (despesas !== null && resumo.despesasCentavos === null))

  const zapDisponivel =
    !carregando &&
    valido &&
    fechamentosFiltrados !== null &&
    despesasFiltradas !== null &&
    resumo.faturamentoCentavos !== null &&
    resumo.despesasCentavos !== null &&
    resumo.diferencaCentavos !== null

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

  function rotuloCurtoPeriodo(): string {
    if (!periodo.inicio && !periodo.fim) return 'Todo o histórico'
    const ini = periodo.inicio ? periodo.inicio.split('-').reverse().join('/') : 'início'
    const fim = periodo.fim ? periodo.fim.split('-').reverse().join('/') : hojeBrasil().split('-').reverse().join('/')
    return ini === fim ? ini : `${ini} a ${fim}`
  }

  return (
    <>
      <PainelTopoDashboard
        nomePerfil={nomePerfil}
        periodo={periodo}
        periodoValido={valido}
        carregando={carregando}
        resumo={resumo}
        comparativo={comparativo}
        quantidadeFechamentos={fechamentosFiltrados?.length ?? 0}
        valoresOcultos={valoresOcultos}
        onAlternarOcultar={() => setValoresOcultos((atual) => !atual)}
        onAlterarPeriodo={setPeriodo}
        onOpenFechamentos={onOpenFechamentos}
        onOpenDespesas={onOpenDespesas}
        onAbrirWifi={() => setWifiAberto(true)}
        onAcaoZap={() => setCardPeriodoAberto(true)}
        onAbrirMenu={onAbrirMenu}
        zapDisponivel={zapDisponivel}
      />

      {!carregando && <AlertaContasDashboard alerta={alertaContas} onOpenContas={onOpenContas} />}

      <IndicadoresDashboard
        resumo={resumo}
        meiosPagamento={meiosPagamento}
        comparativo={comparativo}
        carregando={carregando}
        periodoValido={valido}
        quantidadeDespesas={despesasFiltradas?.length ?? 0}
        valoresOcultos={valoresOcultos}
      />

      <ResumoFrasesDashboard
        evolucao={evolucao}
        meiosPagamento={meiosPagamento}
        carregando={carregando}
        periodoValido={valido}
        valoresOcultos={valoresOcultos}
        onSelecionarUltimos7Dias={() => setPeriodo(periodoRapido('ultimos-7-dias', hojeBrasil()))}
      />

      {(erroFechamentos || erroDespesas) && (
        <div className="card mt-4">
          <p role="alert" className="text-red-700">
            {[erroFechamentos, erroDespesas].filter(Boolean).join(' ')}
          </p>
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
          valoresOcultos={valoresOcultos}
          onVisualizarFechamento={setFechamentoVisualizado}
          onEditarFechamento={onEditarFechamento}
          onOpenDespesas={onOpenDespesas}
        />
      )}

      <AcoesExportacaoDashboard
        periodo={periodo}
        periodoValido={valido}
        carregando={carregando}
        resumo={resumo}
        meiosPagamento={meiosPagamento}
        fechamentos={fechamentosFiltrados}
        despesas={despesasFiltradas}
      />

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
      {cardPeriodoAberto && zapDisponivel && fechamentosFiltrados && despesasFiltradas && (
        <ModalCompartilharPeriodo
          dados={{
            rotuloPeriodo: rotuloCurtoPeriodo(),
            faturamentoCentavos: resumo.faturamentoCentavos ?? 0,
            quantidadeFechamentos: fechamentosFiltrados.length,
            meiosPagamento,
            despesasCentavos: resumo.despesasCentavos ?? 0,
            quantidadeDespesas: despesasFiltradas.length,
            balancoCentavos: resumo.diferencaCentavos ?? 0,
          }}
          textoResumo={
            gerarTextoResumoWhatsapp({
              periodo,
              resumo,
              meiosPagamento,
              quantidadeFechamentos: fechamentosFiltrados.length,
              quantidadeDespesas: despesasFiltradas.length,
            }) ?? ''
          }
          nomeArquivo={`resumo-peixaria-golfinho-${periodo.inicio || 'inicio'}-${periodo.fim || hojeBrasil()}.png`}
          onFechar={() => setCardPeriodoAberto(false)}
        />
      )}
      {wifiAberto && <ModalWifiLoja onFechar={() => setWifiAberto(false)} />}
    </>
  )
}
