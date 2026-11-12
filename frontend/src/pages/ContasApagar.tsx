import { useConfirmarDescarte } from '../hooks/SessaoNavegacao'
import { useEffect, useRef, useState } from 'react'
import ItemConta from '../components/contas/ItemConta'
import { hojeBrasil } from '../utils/contas'
import FormularioConta from '../components/contas/FormularioConta'
import HistoricoContas from '../components/contas/HistoricoContas'
import DialogoAcaoConta from '../components/contas/DialogoAcaoConta'
import type { AcaoConta } from '../components/contas/DialogoAcaoConta'
import type { ContaPagar, DadosConta } from '../types/contas'
import {
  atualizarContaLocal, carregarContas, desfazerPagamentoLocal,
  excluirContaLocal, pagarContaLocal, salvarContaLocal,
} from '../services/contasStorage'

type ContasApagarProps = { onOpenDashboard: () => void; contaSelecionadaId: string | null }

export default function ContasApagar({ onOpenDashboard, contaSelecionadaId }: ContasApagarProps) {
  const [contas, setContas] = useState<ContaPagar[]>([])
  const [selecionada, setSelecionada] = useState<ContaPagar | null>(null)
  const [versao, setVersao] = useState(0)
  const [acao, setAcao] = useState<AcaoConta | null>(null)
  const [erroLeitura, setErroLeitura] = useState('')
  const [erroSalvar, setErroSalvar] = useState('')
  const [erroAcao, setErroAcao] = useState('')
  const [mensagem, setMensagem] = useState('')
  const historico = useRef<HTMLDivElement>(null)

  const confirmarDescarte = useConfirmarDescarte()

  function carregar() {
    try {
      setContas(carregarContas())
      setErroLeitura('')
    } catch {
      setErroLeitura('Não foi possível carregar as contas deste navegador.')
    }
  }
  useEffect(() => { carregar() }, [])

  function abrirFormulario(conta: ContaPagar | null) {
    setSelecionada(conta)
    setVersao((anterior) => anterior + 1)
    setErroSalvar('')
    setMensagem('')
  }

  function salvar(dados: DadosConta) {
    setMensagem('')
    setErroSalvar('')
    try {
      if (selecionada) atualizarContaLocal(selecionada.id, dados)
      else salvarContaLocal(dados)
      abrirFormulario(null)
      carregar()
      setMensagem('Conta de demonstração salva neste navegador.')
    } catch {
      setErroSalvar('Não foi possível salvar. Os campos foram mantidos; confira se a conta ainda está em aberto e tente novamente.')
    }
  }

  function solicitarAcao(proxima: AcaoConta) {
    setErroAcao('')
    setMensagem('')
    setAcao(proxima)
  }

  function confirmarAcao(data: string) {
    if (!acao) return
    setErroAcao('')
    try {
      if (acao.tipo === 'pagar') pagarContaLocal(acao.conta.id, data)
      else if (acao.tipo === 'desfazer') desfazerPagamentoLocal(acao.conta.id)
      else excluirContaLocal(acao.conta.id)
      if (selecionada?.id === acao.conta.id) abrirFormulario(null)
      carregar()
      setMensagem({
        pagar: 'Pagamento registrado. A despesa vinculada já aparece em Despesas e no Dashboard.',
        desfazer: 'Pagamento desfeito. A conta voltou a ficar em aberto e a despesa vinculada saiu dos totais.',
        excluir: 'Conta de demonstração excluída deste navegador.',
      }[acao.tipo])
      setAcao(null)
      requestAnimationFrame(() => historico.current?.focus())
    } catch {
      setErroAcao('Não foi possível concluir. Confira a data, cancele e atualize a lista se a conta já foi alterada. Nenhuma alteração foi aplicada por esta tentativa.')
    }
  }

  const contaVinculada = contas.find((conta) => conta.id === contaSelecionadaId)
  const vinculada = useRef<HTMLElement>(null)
  useEffect(() => {
    if (contaSelecionadaId && !erroLeitura) vinculada.current?.focus()
  }, [contaSelecionadaId, contas, erroLeitura])

  return (
    <>
      {contaSelecionadaId && !erroLeitura && (
        <section ref={vinculada} tabIndex={-1} className="card mt-7" aria-labelledby="conta-vinculada-titulo">
          <h2 id="conta-vinculada-titulo">Conta vinculada à despesa</h2>
          <p className="mt-2 text-sm text-muted">Este registro aparece aqui independentemente dos filtros do histórico.</p>
          {contaVinculada ? (
            <ul><ItemConta conta={contaVinculada} hoje={hojeBrasil()}
              onEditar={(conta) => { if (confirmarDescarte()) abrirFormulario(conta) }} onAcao={solicitarAcao} /></ul>
          ) : <p role="status" className="mt-4">A conta vinculada não foi encontrada. Ela pode ter sido excluída neste navegador.</p>}
        </section>
      )}
      <FormularioConta key={versao} contaInicial={selecionada} onSalvar={salvar}
        onCancelar={() => abrirFormulario(null)} />
      {erroSalvar && <p role="alert" className="mt-4 text-red-700">{erroSalvar}</p>}
      {mensagem && <p role="status" className="mt-4 text-ocean">{mensagem}</p>}
      <div ref={historico} tabIndex={-1} className="mt-5">
        {erroLeitura ? (
          <section className="card">
            <p role="alert" className="text-red-700">{erroLeitura}</p>
            <button type="button" className="secondary-button mt-3" onClick={carregar}>Tentar carregar novamente</button>
          </section>
        ) : <HistoricoContas contas={contas} onEditar={(conta) => { if (confirmarDescarte()) abrirFormulario(conta) }} onAcao={solicitarAcao} />}
      </div>
      {acao && <DialogoAcaoConta acao={acao} erro={erroAcao} onConfirmar={confirmarAcao}
        onCancelar={() => setAcao(null)} />}
      <button type="button" className="secondary-button mt-6" onClick={onOpenDashboard}>Voltar ao dashboard</button>
    </>
  )
}
