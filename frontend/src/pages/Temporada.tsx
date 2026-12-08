import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import CabecalhoTemporada from '../components/temporada/CabecalhoTemporada'
import CardAnaliseIaTemporada from '../components/temporada/CardAnaliseIaTemporada'
import CardRitmoTemporada from '../components/temporada/CardRitmoTemporada'
import GraficoTemporada from '../components/temporada/GraficoTemporada'
import RaioXSemanaTemporada from '../components/temporada/RaioXSemanaTemporada'
import { listarFechamentos } from '../services/fechamentosApi'
import type { Fechamento } from '../types/fechamentos'
import { resumirRecorteTemporada, type RecorteTemporada } from '../utils/temporada'

function hojeLocalIso(agora = new Date()): string {
  const ano = agora.getFullYear()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

type TemporadaProps = {
  onAbrirMenu?: () => void
}

function recorteInicial(hojeIso: string): RecorteTemporada {
  const mes = Number(hojeIso.slice(5, 7))
  if (mes === 12) return 'dez'
  if (mes === 1) return 'jan'
  if (mes === 2) return 'fev'
  if (mes === 3) return 'mar'
  return 'temporada'
}

export default function Temporada({ onAbrirMenu }: TemporadaProps) {
  const hojeIso = useMemo(() => hojeLocalIso(), [])
  const [recorte, setRecorte] = useState<RecorteTemporada>(() => recorteInicial(hojeIso))
  const [fechamentos, setFechamentos] = useState<Fechamento[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const requisicao = useRef(0)

  const carregar = useCallback(async (signal?: AbortSignal) => {
    const atual = ++requisicao.current
    setCarregando(true)
    try {
      const lista = await listarFechamentos(undefined, signal)
      if (signal?.aborted || atual !== requisicao.current) return
      setFechamentos(lista)
      setErro('')
    } catch (causa) {
      if (signal?.aborted || atual !== requisicao.current) return
      setErro(causa instanceof Error ? causa.message : 'Não foi possível carregar os fechamentos.')
    } finally {
      if (!signal?.aborted && atual === requisicao.current) setCarregando(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void carregar(controller.signal)
    return () => controller.abort()
  }, [carregar])

  const resumo = useMemo(
    () => resumirRecorteTemporada(fechamentos, recorte, hojeIso),
    [fechamentos, recorte, hojeIso],
  )

  return (
    <div className="min-w-0 space-y-4">
      <CabecalhoTemporada
        resumo={resumo}
        onSelecionarRecorte={setRecorte}
        onAbrirMenu={onAbrirMenu}
      />

      {erro ? (
        <section className="card">
          <p role="alert" className="text-sm text-red-700">
            {erro}
          </p>
          <button type="button" className="secondary-button mt-3" onClick={() => void carregar()}>
            Tentar novamente
          </button>
        </section>
      ) : carregando ? (
        <section className="card">
          <p role="status" className="text-sm text-muted">
            Carregando comparativo da temporada...
          </p>
        </section>
      ) : (
        <>
          <CardRitmoTemporada resumo={resumo} />
          <CardAnaliseIaTemporada key={recorte} resumo={resumo} />
          <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
            <GraficoTemporada key={recorte} titulo={resumo.tituloGrafico} barras={resumo.barras} />
            <RaioXSemanaTemporada itens={resumo.porDiaSemana} />
          </div>
        </>
      )}
    </div>
  )
}
