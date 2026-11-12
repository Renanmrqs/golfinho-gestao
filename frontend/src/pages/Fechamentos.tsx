import { useConfirmarDescarte } from '../hooks/SessaoNavegacao'
import { useEffect, useRef, useState } from 'react'
import FormularioFechamento from '../components/fechamentos/FormularioFechamento'
import HistoricoFechamentos from '../components/fechamentos/HistoricoFechamentos'
import ConfirmarExclusaoFechamento from '../components/fechamentos/ConfirmarExclusaoFechamento'
import { carregarFechamentos, excluirFechamentoLocal } from '../services/fechamentosStorage'
import type { Fechamento } from '../types/fechamentos'

type FechamentosProps = {
  onOpenDashboard: () => void
  fechamentoInicial: Fechamento | null
}

export default function Fechamentos({ onOpenDashboard, fechamentoInicial }: FechamentosProps) {
  const [fechamentos, setFechamentos] = useState<Fechamento[]>([])
  const [selecionado, setSelecionado] = useState(fechamentoInicial)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [exclusao, setExclusao] = useState<Fechamento | null>(null)
  const [erroExclusao, setErroExclusao] = useState('')
  const [dataEmEdicao, setDataEmEdicao] = useState(fechamentoInicial?.data ?? null)
  const historico = useRef<HTMLElement>(null)
  // A chave reinicia os campos mesmo ao selecionar novamente a mesma data.
  const [versaoFormulario, setVersaoFormulario] = useState(0)

  function atualizarHistorico() {
    try {
      setFechamentos(carregarFechamentos())
      setErro('')
    } catch {
      setErro('N\u00e3o foi poss\u00edvel carregar os fechamentos deste navegador.')
    }
  }

  useEffect(() => { atualizarHistorico() }, [])

  const confirmarDescarte = useConfirmarDescarte()

  function editar(fechamento: Fechamento) {
    if (!confirmarDescarte()) return
    setMensagem('')
    setDataEmEdicao(fechamento.data)
    setSelecionado(fechamento)
    setVersaoFormulario((versao) => versao + 1)
  }

  function solicitarExclusao(fechamento: Fechamento) {
    setMensagem('')
    setErroExclusao('')
    setExclusao(fechamento)
  }

  function confirmarExclusao() {
    if (!exclusao) return
    try {
      const resultado = excluirFechamentoLocal(exclusao.data)
      setFechamentos((registros) => registros.filter((registro) => registro.data !== exclusao.data))
      if (dataEmEdicao === exclusao.data) {
        setSelecionado(null)
        setDataEmEdicao(null)
        setVersaoFormulario((versao) => versao + 1)
      }
      setMensagem(resultado === 'excluido'
        ? 'Fechamento de demonstração excluído deste navegador.'
        : 'Este fechamento já não está salvo neste navegador. O histórico foi atualizado.')
      setExclusao(null)
      requestAnimationFrame(() => historico.current?.focus())
    } catch {
      setErroExclusao('Não foi possível excluir o fechamento. O registro foi mantido. Tente novamente.')
    }
  }

  return (
    <>
      <FormularioFechamento
        key={versaoFormulario}
        fechamentoInicial={selecionado}
        onSalvo={atualizarHistorico}
        onEdicaoAlterada={setDataEmEdicao}
      />
      <section ref={historico} tabIndex={-1} className="card mt-5" aria-label="Histórico de fechamentos">
        {mensagem && <p role="status" className="mb-4 text-ocean">{mensagem}</p>}
        {erro ? (
          <p role="alert" className="text-red-700">{erro}</p>
        ) : (
          <HistoricoFechamentos
            fechamentos={fechamentos}
            onEditar={editar}
            onExcluir={solicitarExclusao}
          />
        )}
      </section>
      {exclusao && (
        <ConfirmarExclusaoFechamento
          fechamento={exclusao}
          erro={erroExclusao}
          onCancelar={() => setExclusao(null)}
          onConfirmar={confirmarExclusao}
        />
      )}
      <button className="secondary-button mt-6" onClick={onOpenDashboard}>
        Voltar ao dashboard
      </button>
    </>
  )
}
