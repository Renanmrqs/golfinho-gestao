import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon'
import { useFiltroSessao } from '../hooks/SessaoNavegacao'
import FiltroPeriodoDashboard from '../components/dashboard/FiltroPeriodoDashboard'
import IndicadoresDashboard from '../components/dashboard/IndicadoresDashboard'
import LancamentosRecentes from '../components/dashboard/LancamentosRecentes'
import { listarFechamentos } from '../services/fechamentosApi'
import { listarDespesas } from '../services/despesasApi'
import type { Fechamento } from '../types/fechamentos'
import type { Despesa } from '../types/despesas'
import { filtrarPeriodo, periodoValido } from '../utils/periodo'
import type { Periodo } from '../utils/periodo'
import { resumirDashboard } from '../utils/resumoDashboard'

type DashboardProps = {
  onOpenFechamentos: () => void
  onEditarFechamento: (fechamento: Fechamento) => void
}

export default function Dashboard({ onOpenFechamentos, onEditarFechamento }: DashboardProps) {
  const [fechamentos, setFechamentos] = useState<Fechamento[] | null>(null)
  const [despesas, setDespesas] = useState<Despesa[] | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erroFechamentos, setErroFechamentos] = useState('')
  const [erroDespesas, setErroDespesas] = useState('')
  const requisicao = useRef(0)
  const [periodo, setPeriodo] = useFiltroSessao<Periodo>('dashboard.periodo', { inicio: '', fim: '' })
  const valido = periodoValido(periodo)
  const fechamentosFiltrados = fechamentos === null ? null : filtrarPeriodo(fechamentos, periodo)
  const despesasFiltradas = despesas === null ? null : filtrarPeriodo(despesas, periodo)
  const resumo = resumirDashboard(fechamentosFiltrados, despesasFiltradas)
  const limiteExcedido = valido && (
    (fechamentos !== null && resumo.faturamentoCentavos === null)
    || (despesas !== null && resumo.despesasCentavos === null)
  )

  const carregar = useCallback(async (signal?: AbortSignal) => {
    const atual = ++requisicao.current
    setCarregando(true)

    const [resFechamentos, resDespesas] = await Promise.allSettled([
      listarFechamentos(undefined, signal),
      listarDespesas(undefined, signal),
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

    setCarregando(false)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void carregar(controller.signal)
    return () => controller.abort()
  }, [carregar])

  return (
    <>
      <section className="mt-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2>Fechamento do dia</h2>
          <p className="mt-1 text-sm text-muted">Registre os valores conferidos em Dinheiro, Pix e Cartão.</p>
        </div>
        <button type="button" className="secondary-button" onClick={onOpenFechamentos}>
          Registrar fechamento <Icon name="arrow" />
        </button>
      </section>
      <FiltroPeriodoDashboard periodo={periodo} valido={valido} onAlterar={setPeriodo} />
      <IndicadoresDashboard resumo={resumo} carregando={carregando} periodoValido={valido} />
      {(erroFechamentos || erroDespesas) && (
        <div className="card mt-5">
          <p role="alert" className="text-red-700">{[erroFechamentos, erroDespesas].filter(Boolean).join(' ')}</p>
          <button type="button" className="secondary-button mt-3" onClick={() => void carregar()}>
            Tentar carregar novamente
          </button>
        </div>
      )}
      {limiteExcedido && <p role="alert" className="mt-4 text-red-700">O acumulado excede o limite permitido. Selecione um período menor.</p>}
      {valido && !carregando && (
        <LancamentosRecentes fechamentos={fechamentosFiltrados} despesas={despesasFiltradas}
          onEditarFechamento={onEditarFechamento} />
      )}
    </>
  )
}
