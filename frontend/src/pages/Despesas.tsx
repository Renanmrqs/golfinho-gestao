import { useConfirmarDescarte } from '../hooks/SessaoNavegacao'
import { useEffect, useRef, useState } from 'react'
import ConfirmarExclusaoDespesa from '../components/despesas/ConfirmarExclusaoDespesa'
import FormularioDespesa from '../components/despesas/FormularioDespesa'
import HistoricoDespesas from '../components/despesas/HistoricoDespesas'
import { atualizarDespesaLocal, carregarDespesas, excluirDespesaLocal, salvarDespesaLocal } from '../services/despesasStorage'
import type { DadosDespesa, Despesa } from '../types/despesas'

type DespesasProps = { onOpenDashboard: () => void; onOpenContas: (id: string) => void }

export default function Despesas({ onOpenDashboard, onOpenContas }: DespesasProps) {
  const [exclusao, setExclusao] = useState<Despesa | null>(null)
  const [erroExclusao, setErroExclusao] = useState('')
  const historico = useRef<HTMLDivElement>(null)
  const [despesas, setDespesas] = useState<Despesa[]>([])
  const [selecionada, setSelecionada] = useState<Despesa | null>(null)
  const [versaoFormulario, setVersaoFormulario] = useState(0)
  const [erroLeitura, setErroLeitura] = useState('')
  const [erroSalvar, setErroSalvar] = useState('')
  const [mensagem, setMensagem] = useState('')

  const confirmarDescarte = useConfirmarDescarte()

  function carregar() {
    try {
      setDespesas(carregarDespesas())
      setErroLeitura('')
    } catch {
      setErroLeitura('Não foi possível carregar as despesas deste navegador.')
    }
  }
  useEffect(() => { carregar() }, [])

  function abrirFormulario(despesa: Despesa | null) {
    setSelecionada(despesa)
    setVersaoFormulario((versao) => versao + 1)
    setErroSalvar('')
    setMensagem('')
  }

  function salvar(dados: DadosDespesa) {
    setErroSalvar('')
    setMensagem('')
    try {
      if (selecionada) {
        const resultado = atualizarDespesaLocal({ ...dados, id: selecionada.id })
        if (resultado === 'nao-encontrado') {
          setErroSalvar('A despesa não foi encontrada. Cancele a edição e atualize a lista.')
          return
        }
      } else {
        salvarDespesaLocal(dados)
      }
      abrirFormulario(null)
      carregar()
      setMensagem(selecionada ? 'Despesa de demonstração atualizada.' : 'Despesa de demonstração salva neste navegador.')
    } catch {
      setErroSalvar('Não foi possível salvar a despesa. Seus campos foram mantidos. Tente novamente.')
    }
  }

  function confirmarExclusao() {
    if (!exclusao) return
    try {
      const resultado = excluirDespesaLocal(exclusao)
      if (selecionada?.id === exclusao.id) abrirFormulario(null)
      carregar()
      setExclusao(null)
      setMensagem(resultado === 'excluido' ? 'Despesa excluída deste navegador.' : 'A despesa já não existe. Lista atualizada.')
      requestAnimationFrame(() => historico.current?.focus())
    } catch {
      setErroExclusao('Não foi possível excluir. A despesa foi mantida; tente novamente.')
    }
  }

  return (
    <>
      <FormularioDespesa key={versaoFormulario} despesaInicial={selecionada}
        onSalvar={salvar} onCancelar={() => abrirFormulario(null)} />
      {erroSalvar && <p role="alert" className="mt-4 text-red-700">{erroSalvar}</p>}
      {mensagem && <p role="status" className="mt-4 text-ocean">{mensagem}</p>}
      <div ref={historico} tabIndex={-1}>
        {erroLeitura ? (
          <section className="card mt-5">
            <p role="alert" className="text-red-700">{erroLeitura}</p>
            <button type="button" className="secondary-button mt-3" onClick={carregar}>Tentar carregar novamente</button>
          </section>
        ) : <HistoricoDespesas despesas={despesas} onEditar={(despesa) => { if (confirmarDescarte()) abrirFormulario(despesa) }} onOpenContas={onOpenContas}
          onExcluir={(despesa) => { setErroExclusao(''); setExclusao(despesa) }} />}
      </div>
      {exclusao && <ConfirmarExclusaoDespesa despesa={exclusao} erro={erroExclusao}
        onCancelar={() => setExclusao(null)} onConfirmar={confirmarExclusao} />}
      <button type="button" className="secondary-button mt-6" onClick={onOpenDashboard}>Voltar ao dashboard</button>
    </>
  )
}
