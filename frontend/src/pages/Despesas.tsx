import { useConfirmarDescarte } from '../hooks/SessaoNavegacao'
import { useCallback, useEffect, useRef, useState } from 'react'
import ConfirmarExclusaoDespesa from '../components/despesas/ConfirmarExclusaoDespesa'
import FormularioDespesa from '../components/despesas/FormularioDespesa'
import HistoricoDespesas from '../components/despesas/HistoricoDespesas'
import ImportarFotoDespesas from '../components/despesas/ImportarFotoDespesas'
import { ErroApiFinanceira } from '../services/apiFinanceira'
import { criarDespesa, editarDespesa, excluirDespesa, listarDespesas } from '../services/despesasApi'
import type { DadosDespesa, Despesa } from '../types/despesas'
import { mesAtualIso } from '../utils/datasLote'

type DespesasProps = {
  onOpenDashboard: () => void
  onOpenContas: (id: string) => void
  mapaPerfis?: Record<string, string>
}

export default function Despesas({ onOpenDashboard, onOpenContas, mapaPerfis = {} }: DespesasProps) {
  const [exclusao, setExclusao] = useState<Despesa | null>(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState('')
  const historico = useRef<HTMLDivElement>(null)
  const requisicao = useRef(0)
  const [despesas, setDespesas] = useState<Despesa[]>([])
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [selecionada, setSelecionada] = useState<Despesa | null>(null)
  const [versaoFormulario, setVersaoFormulario] = useState(0)
  const [mesPadrao, setMesPadrao] = useState(() => mesAtualIso())
  const [focarProximo, setFocarProximo] = useState(false)
  const [erroLeitura, setErroLeitura] = useState('')
  const [erroSalvar, setErroSalvar] = useState('')
  const [mensagem, setMensagem] = useState('')

  const confirmarDescarte = useConfirmarDescarte()

  const carregar = useCallback(async (signal?: AbortSignal) => {
    const atual = ++requisicao.current
    setCarregando(true)
    try {
      const lista = await listarDespesas(undefined, signal)
      if (signal?.aborted || atual !== requisicao.current) return
      setDespesas(lista)
      setErroLeitura('')
    } catch (causa) {
      if (signal?.aborted || atual !== requisicao.current) return
      setErroLeitura(
        causa instanceof Error ? causa.message : 'Não foi possível carregar as despesas.',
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

  function abrirFormulario(despesa: Despesa | null, manterFoco = false) {
    setSelecionada(despesa)
    setFocarProximo(manterFoco)
    setVersaoFormulario((versao) => versao + 1)
    setErroSalvar('')
    setMensagem('')
  }

  async function salvar(dados: DadosDespesa) {
    if (salvando) return
    setErroSalvar('')
    setMensagem('')
    setSalvando(true)
    try {
      if (selecionada) {
        await editarDespesa(selecionada, dados)
      } else {
        await criarDespesa(dados)
      }
      const editando = selecionada !== null
      setMesPadrao(dados.data.slice(0, 7))
      abrirFormulario(null, !editando)
      void carregar()
      setMensagem(editando ? 'Despesa atualizada.' : 'Despesa salva. Pode lançar a próxima do mesmo mês.')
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
          : 'Não foi possível salvar a despesa. Seus campos foram mantidos; tente novamente.',
      )
    } finally {
      setSalvando(false)
    }
  }

  async function confirmarExclusao() {
    if (!exclusao || excluindo) return
    setExcluindo(true)
    setErroExclusao('')
    try {
      await excluirDespesa(exclusao)
      if (selecionada?.id === exclusao.id) abrirFormulario(null)
      setDespesas((atuais) => atuais.filter((item) => item.id !== exclusao.id))
      setExclusao(null)
      setMensagem('Despesa excluída.')
      requestAnimationFrame(() => historico.current?.focus())
    } catch (causa) {
      if (causa instanceof ErroApiFinanceira && causa.status === 404) {
        if (selecionada?.id === exclusao.id) abrirFormulario(null)
        void carregar()
        setExclusao(null)
        setMensagem('A despesa já não estava ativa. Lista atualizada.')
        requestAnimationFrame(() => historico.current?.focus())
        return
      }
      if (causa instanceof ErroApiFinanceira && causa.status === 409) {
        void carregar()
      }
      setErroExclusao(
        causa instanceof Error
          ? causa.message
          : 'Não foi possível excluir. A despesa foi mantida; tente novamente.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <>
      <ImportarFotoDespesas
        onImportado={(qtd) => {
          setMensagem(`${qtd} ${qtd === 1 ? 'despesa importada' : 'despesas importadas'} da foto.`)
          void carregar()
        }}
      />
      <FormularioDespesa
        key={versaoFormulario}
        despesaInicial={selecionada}
        mesPadrao={mesPadrao}
        focarDescricao={focarProximo}
        salvando={salvando}
        onSalvar={(dados) => void salvar(dados)}
        onCancelar={() => abrirFormulario(null)}
      />
      {erroSalvar && <p role="alert" className="mt-4 text-red-700">{erroSalvar}</p>}
      {mensagem && <p role="status" className="mt-4 text-ocean">{mensagem}</p>}
      <div ref={historico} tabIndex={-1}>
        {erroLeitura ? (
          <section className="card mt-5">
            <p role="alert" className="text-red-700">{erroLeitura}</p>
            <button type="button" className="secondary-button mt-3" onClick={() => void carregar()}>
              Tentar carregar novamente
            </button>
          </section>
        ) : carregando ? (
          <section className="card mt-5">
            <p role="status" className="text-muted">Carregando despesas...</p>
          </section>
        ) : (
          <HistoricoDespesas
            despesas={despesas}
            mapaPerfis={mapaPerfis}
            onEditar={(despesa) => { if (confirmarDescarte()) abrirFormulario(despesa) }}
            onOpenContas={onOpenContas}
            onExcluir={(despesa) => { setErroExclusao(''); setExclusao(despesa) }}
          />
        )}
      </div>
      {exclusao && (
        <ConfirmarExclusaoDespesa
          despesa={exclusao}
          erro={erroExclusao}
          excluindo={excluindo}
          onCancelar={() => { if (!excluindo) setExclusao(null) }}
          onConfirmar={() => void confirmarExclusao()}
        />
      )}
      <button type="button" className="secondary-button mt-6" onClick={onOpenDashboard}>
        Voltar ao dashboard
      </button>
    </>
  )
}
