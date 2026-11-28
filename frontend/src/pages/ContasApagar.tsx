import { useConfirmarDescarte } from '../hooks/SessaoNavegacao'
import { useCallback, useEffect, useRef, useState } from 'react'
import ItemConta from '../components/contas/ItemConta'
import { hojeBrasil } from '../utils/contas'
import FormularioConta from '../components/contas/FormularioConta'
import HistoricoContas from '../components/contas/HistoricoContas'
import DialogoAcaoConta from '../components/contas/DialogoAcaoConta'
import type { AcaoConta } from '../components/contas/DialogoAcaoConta'
import type { ContaPagar, DadosConta } from '../types/contas'
import { ErroApiFinanceira } from '../services/apiFinanceira'
import {
  criarConta,
  desfazerPagamentoConta,
  editarConta,
  excluirConta,
  listarContas,
  pagarConta,
} from '../services/contasApi'

type ContasApagarProps = {
  onOpenDashboard: () => void
  contaSelecionadaId: string | null
  mapaPerfis?: Record<string, string>
}

export default function ContasApagar({
  onOpenDashboard,
  contaSelecionadaId,
  mapaPerfis = {},
}: ContasApagarProps) {
  const [contas, setContas] = useState<ContaPagar[]>([])
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [executandoAcao, setExecutandoAcao] = useState(false)
  const [selecionada, setSelecionada] = useState<ContaPagar | null>(null)
  const [versaoFormulario, setVersaoFormulario] = useState(0)
  const [acao, setAcao] = useState<AcaoConta | null>(null)
  const [erroLeitura, setErroLeitura] = useState('')
  const [erroSalvar, setErroSalvar] = useState('')
  const [erroAcao, setErroAcao] = useState('')
  const [mensagem, setMensagem] = useState('')
  const historico = useRef<HTMLDivElement>(null)
  const requisicao = useRef(0)

  const confirmarDescarte = useConfirmarDescarte()

  const carregar = useCallback(async (signal?: AbortSignal) => {
    const atual = ++requisicao.current
    setCarregando(true)
    try {
      const lista = await listarContas(signal)
      if (signal?.aborted || atual !== requisicao.current) return
      setContas(lista)
      setErroLeitura('')
    } catch (causa) {
      if (signal?.aborted || atual !== requisicao.current) return
      setErroLeitura(
        causa instanceof Error ? causa.message : 'Não foi possível carregar as contas a pagar.',
      )
    } finally {
      if (!signal?.aborted && atual === requisicao.current) setCarregando(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void carregar(controller.signal)
    return () => controller.abort()
  }, [carregar])

  function abrirFormulario(conta: ContaPagar | null) {
    setSelecionada(conta)
    setVersaoFormulario((anterior) => anterior + 1)
    setErroSalvar('')
    setMensagem('')
  }

  async function salvar(dados: DadosConta) {
    if (salvando) return
    setMensagem('')
    setErroSalvar('')
    setSalvando(true)
    try {
      if (selecionada) await editarConta(selecionada, dados)
      else await criarConta(dados)
      const editando = selecionada !== null
      abrirFormulario(null)
      void carregar()
      setMensagem(editando ? 'Conta atualizada.' : 'Conta salva.')
    } catch (causa) {
      if (
        selecionada &&
        causa instanceof ErroApiFinanceira &&
        (causa.status === 404 || causa.status === 409)
      ) {
        void carregar()
      }
      setErroSalvar(
        causa instanceof Error
          ? causa.message
          : 'Não foi possível salvar. Os campos foram mantidos; tente novamente.',
      )
    } finally {
      setSalvando(false)
    }
  }

  function solicitarAcao(proxima: AcaoConta) {
    setErroAcao('')
    setMensagem('')
    setAcao(proxima)
  }

  async function confirmarAcao(data: string) {
    if (!acao || executandoAcao) return
    setExecutandoAcao(true)
    setErroAcao('')
    try {
      if (acao.tipo === 'pagar') await pagarConta(acao.conta, data)
      else if (acao.tipo === 'desfazer') await desfazerPagamentoConta(acao.conta)
      else await excluirConta(acao.conta)

      if (selecionada?.id === acao.conta.id) abrirFormulario(null)
      void carregar()
      setMensagem({
        pagar: 'Pagamento registrado. A despesa vinculada já aparece em Despesas e no Dashboard.',
        desfazer: 'Pagamento desfeito. A conta voltou a ficar em aberto e a despesa vinculada saiu dos totais.',
        excluir: 'Conta excluída.',
      }[acao.tipo])
      setAcao(null)
      requestAnimationFrame(() => historico.current?.focus())
    } catch (causa) {
      if (acao.tipo === 'excluir' && causa instanceof ErroApiFinanceira && causa.status === 404) {
        if (selecionada?.id === acao.conta.id) abrirFormulario(null)
        void carregar()
        setMensagem('Esta conta já não estava ativa. Lista atualizada.')
        setAcao(null)
        requestAnimationFrame(() => historico.current?.focus())
        return
      }
      if (causa instanceof ErroApiFinanceira && (causa.status === 404 || causa.status === 409)) {
        void carregar()
      }
      setErroAcao(
        causa instanceof Error
          ? causa.message
          : 'Não foi possível concluir a operação. Tente novamente.',
      )
    } finally {
      setExecutandoAcao(false)
    }
  }

  const contaVinculada = contas.find((conta) => conta.id === contaSelecionadaId)
  const vinculada = useRef<HTMLElement>(null)
  useEffect(() => {
    if (contaSelecionadaId && !erroLeitura && !carregando) vinculada.current?.focus()
  }, [contaSelecionadaId, contas, erroLeitura, carregando])

  return (
    <>
      {contaSelecionadaId && !erroLeitura && !carregando && (
        <section ref={vinculada} tabIndex={-1} className="card mt-7" aria-labelledby="conta-vinculada-titulo">
          <h2 id="conta-vinculada-titulo">Conta vinculada à despesa</h2>
          <p className="mt-2 text-sm text-muted">Este registro aparece aqui independentemente dos filtros do histórico.</p>
          {contaVinculada ? (
            <ul>
              <ItemConta
                conta={contaVinculada}
                hoje={hojeBrasil()}
                mapaPerfis={mapaPerfis}
                onEditar={(conta) => { if (confirmarDescarte()) abrirFormulario(conta) }}
                onAcao={solicitarAcao}
              />
            </ul>
          ) : (
            <p role="status" className="mt-4">
              A conta vinculada não foi encontrada. Ela pode ter sido excluída.
            </p>
          )}
        </section>
      )}
      <FormularioConta
        key={versaoFormulario}
        contaInicial={selecionada}
        salvando={salvando}
        onSalvar={(dados) => void salvar(dados)}
        onCancelar={() => abrirFormulario(null)}
      />
      {erroSalvar && <p role="alert" className="mt-4 text-red-700">{erroSalvar}</p>}
      {mensagem && <p role="status" className="mt-4 text-ocean">{mensagem}</p>}
      <div ref={historico} tabIndex={-1} className="mt-5">
        {erroLeitura ? (
          <section className="card">
            <p role="alert" className="text-red-700">{erroLeitura}</p>
            <button type="button" className="secondary-button mt-3" onClick={() => void carregar()}>
              Tentar carregar novamente
            </button>
          </section>
        ) : carregando ? (
          <section className="card">
            <p role="status" className="text-muted">Carregando contas a pagar...</p>
          </section>
        ) : (
          <HistoricoContas
            contas={contas}
            mapaPerfis={mapaPerfis}
            onEditar={(conta) => { if (confirmarDescarte()) abrirFormulario(conta) }}
            onAcao={solicitarAcao}
          />
        )}
      </div>
      {acao && (
        <DialogoAcaoConta
          acao={acao}
          erro={erroAcao}
          executando={executandoAcao}
          onConfirmar={(data) => void confirmarAcao(data)}
          onCancelar={() => { if (!executandoAcao) setAcao(null) }}
        />
      )}
      <button type="button" className="secondary-button mt-6" onClick={onOpenDashboard}>
        Voltar ao dashboard
      </button>
    </>
  )
}
