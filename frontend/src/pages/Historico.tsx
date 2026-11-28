import { useCallback, useEffect, useRef, useState } from 'react'
import { useFiltroSessao } from '../hooks/SessaoNavegacao'
import { listarHistorico } from '../services/historicoApi'
import type { FiltroModuloHistorico, ItemHistorico } from '../types/historico'
import { formatarDataHoraBr, resumirEventoHistorico } from '../utils/historico'

type HistoricoProps = {
  onOpenDashboard: () => void
}

const FILTROS: { id: FiltroModuloHistorico; rotulo: string }[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'fechamentos', rotulo: 'Fechamentos' },
  { id: 'despesas', rotulo: 'Despesas' },
  { id: 'contas', rotulo: 'Contas a pagar' },
]

function corEtiqueta(acao: string): string {
  if (acao === 'excluir') return 'bg-rose-50 text-rose-800 border border-rose-200'
  if (acao === 'editar' || acao === 'desfazer_pagamento') return 'bg-amber-50 text-amber-900 border border-amber-200'
  return 'bg-teal-50 text-teal-800 border border-teal-200'
}

export default function Historico({ onOpenDashboard }: HistoricoProps) {
  const [modulo, setModulo] = useFiltroSessao<FiltroModuloHistorico>('historico.modulo', 'todos')
  const [itens, setItens] = useState<ItemHistorico[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const requisicao = useRef(0)

  const carregar = useCallback(async (filtro: FiltroModuloHistorico, signal?: AbortSignal) => {
    const atual = ++requisicao.current
    setCarregando(true)
    try {
      const lista = await listarHistorico(filtro, 60, signal)
      if (signal?.aborted || atual !== requisicao.current) return
      setItens(lista)
      setErro('')
    } catch (causa) {
      if (signal?.aborted || atual !== requisicao.current) return
      setErro(causa instanceof Error ? causa.message : 'Não foi possível carregar o histórico.')
    } finally {
      if (!signal?.aborted && atual === requisicao.current) setCarregando(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void carregar(modulo, controller.signal)
    return () => controller.abort()
  }, [carregar, modulo])

  return (
    <>
      <section className="card mt-6" aria-labelledby="titulo-historico">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="titulo-historico">Registro de atividade da equipe</h2>
            <p className="mt-1 text-sm text-muted">
              Últimas 60 ações de criação, edição, pagamento e exclusão com quem estava selecionado no aparelho.
            </p>
          </div>
          <button
            type="button"
            className="secondary-button"
            disabled={carregando}
            onClick={() => void carregar(modulo)}
          >
            Atualizar
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5" role="group" aria-label="Filtrar por módulo">
          {FILTROS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`secondary-button ${modulo === item.id ? 'active-filter' : ''}`}
              aria-pressed={modulo === item.id}
              onClick={() => setModulo(item.id)}
            >
              {item.rotulo}
            </button>
          ))}
        </div>

        {erro ? (
          <div className="mt-5">
            <p role="alert" className="text-red-700">{erro}</p>
            <button type="button" className="secondary-button mt-3" onClick={() => void carregar(modulo)}>
              Tentar novamente
            </button>
          </div>
        ) : carregando ? (
          <p role="status" className="mt-5 text-muted">Carregando histórico...</p>
        ) : itens.length === 0 ? (
          <p className="mt-5 text-muted">Nenhuma atividade registrada para este filtro ainda.</p>
        ) : (
          <ul className="mt-5 divide-y divide-slate-100">
            {itens.map((evento) => {
              const resumo = resumirEventoHistorico(evento)
              return (
                <li key={evento.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
                  <div className="min-w-0 flex-1 basis-56">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${corEtiqueta(evento.acao)}`}>
                        {resumo.etiquetaAcao}
                      </span>
                      <h3 className="break-words">{resumo.titulo}</h3>
                    </div>
                    <p className="tabular mt-1 text-sm text-slate-700">{resumo.detalhe}</p>
                  </div>
                  <div className="text-left text-xs text-muted sm:text-right">
                    <p className="font-bold text-slate-800">{evento.perfilNome}</p>
                    <p className="tabular mt-0.5">{formatarDataHoraBr(evento.ocorridoEm)}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <button type="button" className="secondary-button mt-6" onClick={onOpenDashboard}>
        Voltar ao dashboard
      </button>
    </>
  )
}
