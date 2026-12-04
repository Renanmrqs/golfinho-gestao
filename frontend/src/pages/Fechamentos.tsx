import { useConfirmarDescarte } from '../hooks/SessaoNavegacao'
import { useCallback, useEffect, useRef, useState } from 'react'
import FormularioFechamento from '../components/fechamentos/FormularioFechamento'
import HistoricoFechamentos from '../components/fechamentos/HistoricoFechamentos'
import ConfirmarExclusaoFechamento from '../components/fechamentos/ConfirmarExclusaoFechamento'
import ControleNotificacoesPush from '../components/fechamentos/ControleNotificacoesPush'
import ImportarFotoFechamentos from '../components/fechamentos/ImportarFotoFechamentos'
import ModalCompartilharFechamento from '../components/fechamentos/ModalCompartilharFechamento'
import { ErroApiFinanceira } from '../services/apiFinanceira'
import { excluirFechamento, listarFechamentos } from '../services/fechamentosApi'
import type { Fechamento } from '../types/fechamentos'

type FechamentosProps = {
  onOpenDashboard: () => void
  fechamentoInicial: Fechamento | null
  perfilId: string
  mapaPerfis?: Record<string, string>
  onAbrirMenu?: () => void
}

export default function Fechamentos({
  onOpenDashboard,
  fechamentoInicial,
  perfilId,
  mapaPerfis = {},
  onAbrirMenu,
}: FechamentosProps) {
  const [fechamentos, setFechamentos] = useState<Fechamento[]>([])
  const [carregando, setCarregando] = useState(true)
  const [selecionado, setSelecionado] = useState(fechamentoInicial)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [exclusao, setExclusao] = useState<Fechamento | null>(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState('')
  const [compartilhamento, setCompartilhamento] = useState<{
    fechamento: Fechamento
    titulo?: string
    subtitulo?: string
  } | null>(null)
  const [idEmEdicao, setIdEmEdicao] = useState(fechamentoInicial?.id ?? null)
  const [formularioAberto, setFormularioAberto] = useState(Boolean(fechamentoInicial))
  const historico = useRef<HTMLElement>(null)
  const requisicao = useRef(0)
  // A chave reinicia os campos mesmo ao selecionar novamente a mesma data.
  const [versaoFormulario, setVersaoFormulario] = useState(0)

  const atualizarHistorico = useCallback(async (signal?: AbortSignal) => {
    const atual = ++requisicao.current
    setCarregando(true)
    try {
      const lista = await listarFechamentos(undefined, signal)
      if (signal?.aborted || atual !== requisicao.current) return
      setFechamentos(lista)
      setErro('')
    } catch (causa) {
      if (signal?.aborted || atual !== requisicao.current) return
      setErro(
        causa instanceof Error
          ? causa.message
          : 'Não foi possível carregar os fechamentos.',
      )
    } finally {
      if (!signal?.aborted && atual === requisicao.current) setCarregando(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void atualizarHistorico(controller.signal)
    return () => controller.abort()
  }, [atualizarHistorico])

  const confirmarDescarte = useConfirmarDescarte()

  function editar(fechamento: Fechamento) {
    if (!confirmarDescarte()) return
    setMensagem('')
    setIdEmEdicao(fechamento.id)
    setSelecionado(fechamento)
    setFormularioAberto(true)
    setVersaoFormulario((versao) => versao + 1)
  }

  function alternarFormularioManual() {
    if (formularioAberto) {
      if (!confirmarDescarte()) return
      setSelecionado(null)
      setIdEmEdicao(null)
      setFormularioAberto(false)
      return
    }
    setSelecionado(null)
    setIdEmEdicao(null)
    setVersaoFormulario((versao) => versao + 1)
    setFormularioAberto(true)
  }

  function solicitarExclusao(fechamento: Fechamento) {
    setMensagem('')
    setErroExclusao('')
    setExclusao(fechamento)
  }

  async function confirmarExclusao() {
    if (!exclusao || excluindo) return
    setExcluindo(true)
    setErroExclusao('')
    try {
      await excluirFechamento(exclusao.id, exclusao.versao)
      setFechamentos((registros) => registros.filter((registro) => registro.id !== exclusao.id))
      if (idEmEdicao === exclusao.id) {
        setSelecionado(null)
        setIdEmEdicao(null)
        setVersaoFormulario((versao) => versao + 1)
      }
      setMensagem('Fechamento excluído.')
      setExclusao(null)
      requestAnimationFrame(() => historico.current?.focus())
    } catch (causa) {
      if (causa instanceof ErroApiFinanceira && causa.status === 404) {
        void atualizarHistorico()
        if (idEmEdicao === exclusao.id) {
          setSelecionado(null)
          setIdEmEdicao(null)
          setVersaoFormulario((versao) => versao + 1)
        }
        setMensagem('Este fechamento já não estava ativo. O histórico foi atualizado.')
        setExclusao(null)
        requestAnimationFrame(() => historico.current?.focus())
        return
      }
      if (causa instanceof ErroApiFinanceira && causa.status === 409) {
        void atualizarHistorico()
      }
      setErroExclusao(
        causa instanceof Error
          ? causa.message
          : 'Não foi possível excluir o fechamento. O registro foi mantido. Tente novamente.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <>
      <ImportarFotoFechamentos
        fechamentosExistentes={fechamentos}
        formularioManualAberto={formularioAberto}
        onAlternarFormularioManual={alternarFormularioManual}
        onAbrirMenu={onAbrirMenu}
        onImportado={(salvos) => {
          const qtd = salvos.length
          setMensagem(`${qtd} ${qtd === 1 ? 'fechamento importado' : 'fechamentos importados'} da foto.`)
          void atualizarHistorico()
          if (qtd === 1) {
            setCompartilhamento({
              fechamento: salvos[0],
              titulo: 'Fechamento salvo! Enviar no WhatsApp',
            })
          }
        }}
      />
      <ControleNotificacoesPush perfilId={perfilId} exibirQuando="inativo" />
      {formularioAberto && (
        <FormularioFechamento
          key={versaoFormulario}
          fechamentoInicial={selecionado}
          onSalvo={(fechamentoSalvo) => {
            void atualizarHistorico()
            setFormularioAberto(false)
            setSelecionado(null)
            setIdEmEdicao(null)
            if (fechamentoSalvo) {
              setCompartilhamento({
                fechamento: fechamentoSalvo,
                titulo: 'Fechamento salvo! Enviar no WhatsApp',
              })
            }
          }}
          onEdicaoAlterada={setIdEmEdicao}
          onCancelarEdicao={() => {
            setFormularioAberto(false)
            setSelecionado(null)
            setIdEmEdicao(null)
          }}
        />
      )}
      <section
        ref={historico}
        tabIndex={-1}
        className="-mx-5 bg-white px-5 py-5 sm:-mx-9 sm:px-9 lg:mx-0 lg:mt-5 lg:rounded-2xl lg:border lg:border-slate-200/90 lg:p-6"
        aria-label="Histórico de fechamentos"
      >
        {mensagem && <p role="status" className="mb-4 text-ocean">{mensagem}</p>}
        {erro ? (
          <div>
            <p role="alert" className="text-red-700">{erro}</p>
            <button
              type="button"
              className="secondary-button mt-3"
              onClick={() => void atualizarHistorico()}
            >
              Tentar carregar novamente
            </button>
          </div>
        ) : carregando ? (
          <p role="status" className="text-muted">Carregando fechamentos...</p>
        ) : (
          <HistoricoFechamentos
            fechamentos={fechamentos}
            mapaPerfis={mapaPerfis}
            onEditar={editar}
            onExcluir={solicitarExclusao}
            onVisualizar={(fechamento) =>
              setCompartilhamento({
                fechamento,
                titulo: `Fechamento de ${fechamento.data.split('-').reverse().join('/')}`,
                subtitulo: 'Confira o resumo do dia ou envie a imagem no WhatsApp.',
              })
            }
            onCompartilhar={(fechamento) => setCompartilhamento({ fechamento })}
          />
        )}
      </section>
      {exclusao && (
        <ConfirmarExclusaoFechamento
          fechamento={exclusao}
          erro={erroExclusao}
          excluindo={excluindo}
          onCancelar={() => { if (!excluindo) setExclusao(null) }}
          onConfirmar={() => void confirmarExclusao()}
        />
      )}
      {compartilhamento && (
        <ModalCompartilharFechamento
          fechamento={compartilhamento.fechamento}
          nomeAutor={
            mapaPerfis[compartilhamento.fechamento.criadoPorId ?? perfilId] ??
            mapaPerfis[perfilId]
          }
          titulo={compartilhamento.titulo}
          subtitulo={compartilhamento.subtitulo}
          onFechar={() => setCompartilhamento(null)}
        />
      )}
      <ControleNotificacoesPush perfilId={perfilId} exibirQuando="ativo" />
      <button className="secondary-button mt-6 hidden lg:inline-flex" onClick={onOpenDashboard}>
        Voltar ao dashboard
      </button>
    </>
  )
}
