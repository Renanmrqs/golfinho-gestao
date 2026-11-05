import Icon from '../components/Icon'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Fechamento } from '../types/fechamentos'
import {
  salvarFechamentoLocal,
  carregarFechamentos,
  atualizarFechamentoLocal,
} from '../services/fechamentosStorage'

type FechamentosProps = {
  onOpenDashboard: () => void
  fechamentoInicial: Fechamento | null
}

export default function Fechamentos({ onOpenDashboard, fechamentoInicial }: FechamentosProps) {
  // O App troca a key quando muda entre cadastro novo e um registro selecionado.
  const [data, setData] = useState(fechamentoInicial?.data ?? '')
  const [dinheiro, setDinheiro] = useState(
    fechamentoInicial ? (fechamentoInicial.dinheiroCentavos / 100).toFixed(2) : ''
  )
  const [pix, setPix] = useState(
    fechamentoInicial ? (fechamentoInicial.pixCentavos / 100).toFixed(2) : ''
  )
  const [cartao, setCartao] = useState(
    fechamentoInicial ? (fechamentoInicial.cartaoCentavos / 100).toFixed(2) : ''
  )
  const [dataEmEdicao, setDataEmEdicao] = useState<string | null>(fechamentoInicial?.data ?? null)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [fechamentos, setFechamentos] = useState<Fechamento[]>([])

  const total = Number(dinheiro) + Number(pix) + Number(cartao)

  useEffect(() => {
    try {
      setFechamentos(carregarFechamentos())
    } catch {
      setErro('Não foi possível carregar os fechamentos deste navegador.')
    }
  }, [])

  function salvarFechamento(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMensagem('')

    const fechamento: Fechamento = {
      data,
      dinheiroCentavos: Math.round(Number(dinheiro) * 100),
      pixCentavos: Math.round(Number(pix) * 100),
      cartaoCentavos: Math.round(Number(cartao) * 100),
    }

    const valores = [
      fechamento.dinheiroCentavos,
      fechamento.pixCentavos,
      fechamento.cartaoCentavos,
    ]
    const valoresInvalidos = valores.some(
      (valor) => !Number.isSafeInteger(valor) || valor < 0
    )
    const camposVazios =
      !data || !dinheiro.trim() || !pix.trim() || !cartao.trim()

    if (camposVazios || valoresInvalidos) {
      setErro('Informe a data e preencha os valores com números não negativos.')
      return
    }

    setErro('')

    try {
      const editando = dataEmEdicao !== null

      if (editando) {
        if (data !== dataEmEdicao) {
          setErro('Mantenha a data original do fechamento durante a edição.')
          return
        }

        const resultado = atualizarFechamentoLocal(fechamento)

        if (resultado === 'nao-encontrado') {
          setErro('O fechamento não foi encontrado. Atualize o histórico.')
          return
        }
      } else {
        const resultado = salvarFechamentoLocal(fechamento)

        if (resultado === 'duplicado') {
          setErro('Já existe um fechamento nesta data. Selecione Editar no histórico.')
          return
        }
      }

      setDataEmEdicao(null)
      setData('')
      setDinheiro('')
      setPix('')
      setCartao('')
      setErro('')
      atualizarHistorico()
      setMensagem(
        editando
          ? 'Fechamento de demonstração atualizado.'
          : 'Fechamento de demonstração salvo neste navegador.'
      )
    } catch {
      setErro('Não foi possível salvar no navegador. Tente novamente.')
    }
  }

  function atualizarHistorico() {
    try {
      setFechamentos(carregarFechamentos())
    } catch {
      setErro('Não foi possível carregar os fechamentos deste navegador.')
    }
  }

  function iniciarEdicao(fechamento: Fechamento) {
    setDataEmEdicao(fechamento.data)
    setData(fechamento.data)
    setDinheiro((fechamento.dinheiroCentavos / 100).toFixed(2))
    setPix((fechamento.pixCentavos / 100).toFixed(2))
    setCartao((fechamento.cartaoCentavos / 100).toFixed(2))
    setErro('')
    setMensagem('')
  }

  function cancelarEdicao() {
    setDataEmEdicao(null)
    setData('')
    setDinheiro('')
    setPix('')
    setCartao('')
    setErro('')
    setMensagem('')
  }

  return (
    <section className="card mt-7">
      <span className="empty-icon">
        <Icon name="fechamentos" />
      </span>
      <h2>{dataEmEdicao !== null ? 'Editar fechamento' : 'Registrar fechamento'}</h2>

      <form className="mt-6" onSubmit={salvarFechamento}>
        <label htmlFor="data">Data do fechamento</label>
        <input
          id="data"
          name="data"
          type="date"
          value={data}
          onChange={(event) => setData(event.target.value)}
          className="mt-2 block rounded-lg border border-slate-300 p-3"
          disabled={dataEmEdicao !== null}
          required
        />

        <label htmlFor="dinheiro" className="mt-4 block">Dinheiro (R$)</label>
        <input
          id="dinheiro"
          name="dinheiro"
          type="number"
          min="0"
          step="0.01"
          value={dinheiro}
          onChange={(event) => setDinheiro(event.target.value)}
          className="mt-2 block rounded-lg border border-slate-300 p-3"
          required
        />

        <label htmlFor="pix" className="mt-4 block">Pix (R$)</label>
        <input
          id="pix"
          name="pix"
          type="number"
          min="0"
          step="0.01"
          value={pix}
          onChange={(event) => setPix(event.target.value)}
          className="mt-2 block rounded-lg border border-slate-300 p-3"
          required
        />

        <label htmlFor="cartao" className="mt-4 block">Cartão (R$)</label>
        <input
          id="cartao"
          name="cartao"
          type="number"
          min="0"
          step="0.01"
          value={cartao}
          onChange={(event) => setCartao(event.target.value)}
          className="mt-2 block rounded-lg border border-slate-300 p-3"
          required
        />

        <p className="mt-6 font-semibold">
          Total do fechamento:{' '}
          <output>
            {total.toLocaleString('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            })}
          </output>
        </p>

        {erro && (
          <p role="alert" className="mt-4 text-red-700">{erro}</p>
        )}
        {mensagem && (
          <p role="status" className="mt-4 text-ocean">{mensagem}</p>
        )}

        <button type="submit" className="primary-button">
          {dataEmEdicao !== null ? 'Salvar alterações' : 'Salvar fechamento'}
        </button>
        {dataEmEdicao !== null && (
          <button
            type="button"
            className="secondary-button mt-3"
            onClick={cancelarEdicao}
          >
            Cancelar edição
          </button>
        )}
      </form>

      <p className="mt-4">Fechamentos encontrados: {fechamentos.length}</p>
      {fechamentos.length === 0 ? (
        <p className="mt-4 text-muted">Nenhum fechamento carregado.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {fechamentos.map((fechamento) => {
            const totalCentavos =
              fechamento.dinheiroCentavos +
              fechamento.pixCentavos +
              fechamento.cartaoCentavos

            return (
              <li key={fechamento.data} className="rounded-lg border border-slate-200 p-4">
                <h3>{fechamento.data.split('-').reverse().join('/')}</h3>
                <p className="mt-2">
                  Total:{' '}
                  {(totalCentavos / 100).toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  })}
                </p>
                <button
                  type="button"
                  className="secondary-button mt-3"
                  onClick={() => iniciarEdicao(fechamento)}
                >
                  Editar
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <button className="secondary-button mt-6" onClick={onOpenDashboard}>
        Voltar ao dashboard
      </button>
    </section>
  )
}
