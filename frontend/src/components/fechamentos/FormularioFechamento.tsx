import Icon from '../Icon'
import { useFormularioProtegido, useConfirmarDescarte } from '../../hooks/SessaoNavegacao'
import { useEffect, useRef, useState } from 'react'
import { dataValida, paraCentavos, somarCentavos, moeda } from '../../utils/financeiro'
import type { FormEvent } from 'react'
import type { Fechamento } from '../../types/fechamentos'
import {
  salvarFechamentoLocal,
  carregarFechamentos,
  atualizarFechamentoLocal,
} from '../../services/fechamentosStorage'

type FormularioFechamentoProps = {
  onSalvo: () => void
  fechamentoInicial: Fechamento | null
  onEdicaoAlterada: (data: string | null) => void
}

export default function FormularioFechamento({
  onSalvo, fechamentoInicial, onEdicaoAlterada,
}: FormularioFechamentoProps) {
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
  const marcarBase = useFormularioProtegido([data, dinheiro, pix, cartao])
  const confirmarDescarte = useConfirmarDescarte()
  const [dataEmEdicao, setDataEmEdicao] = useState<string | null>(fechamentoInicial?.data ?? null)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')

  const [duplicado, setDuplicado] = useState<Fechamento | null>(null)
  const dinheiroInput = useRef<HTMLInputElement>(null)
  const parcelas = [dinheiro, pix, cartao].map((texto) => texto === '' ? 0 : paraCentavos(texto))
  const total = parcelas.some((valor) => valor === null) ? null : somarCentavos(parcelas as number[])
  useEffect(() => {
    if (fechamentoInicial) dinheiroInput.current?.focus()
  }, [fechamentoInicial])

  function salvarFechamento(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMensagem('')

    setDuplicado(null)
    const dinheiroCentavos = paraCentavos(dinheiro)
    const pixCentavos = paraCentavos(pix)
    const cartaoCentavos = paraCentavos(cartao)
    if (!dataValida(data)) {
      setErro('Informe uma data válida para o fechamento.')
      return
    }
    if (dinheiroCentavos === null || pixCentavos === null || cartaoCentavos === null || total === null) {
      setErro('Preencha os três valores com números não negativos de até duas casas decimais, dentro do limite permitido.')
      return
    }
    const fechamento: Fechamento = { data, dinheiroCentavos, pixCentavos, cartaoCentavos }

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
          const existente = carregarFechamentos().find((registro) => registro.data === data)
          setDuplicado(existente ?? null)
          setErro(existente
            ? 'Já existe um fechamento nesta data. Abra o registro salvo para editar.'
            : 'Há um registro inválido nesta data. Ele foi preservado; não foi possível abrir a edição.')
          return
        }
      }

      marcarBase(['', '', '', ''])
      setDataEmEdicao(null)
      onEdicaoAlterada(null)
      setData('')
      setDinheiro('')
      setPix('')
      setCartao('')
      setErro('')
      onSalvo()
      setMensagem(
        editando
          ? 'Fechamento de demonstração atualizado.'
          : 'Fechamento de demonstração salvo neste navegador.'
      )
    } catch {
      setErro('Não foi possível salvar no navegador. Tente novamente.')
    }
  }

  function iniciarEdicao(fechamento: Fechamento) {
    if (!confirmarDescarte()) return
    marcarBase([fechamento.data, (fechamento.dinheiroCentavos / 100).toFixed(2), (fechamento.pixCentavos / 100).toFixed(2), (fechamento.cartaoCentavos / 100).toFixed(2)])
    onEdicaoAlterada(fechamento.data)
    setDuplicado(null)
    setDataEmEdicao(fechamento.data)
    dinheiroInput.current?.focus()
    setData(fechamento.data)
    setDinheiro((fechamento.dinheiroCentavos / 100).toFixed(2))
    setPix((fechamento.pixCentavos / 100).toFixed(2))
    setCartao((fechamento.cartaoCentavos / 100).toFixed(2))
    setErro('')
    setMensagem('')
  }

  function cancelarEdicao() {
    marcarBase(['', '', '', ''])
    onEdicaoAlterada(null)
    setDuplicado(null)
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

      <form className="mt-6 grid gap-x-5 sm:grid-cols-3" onSubmit={salvarFechamento}>
        <div className="sm:col-span-3">
          <label htmlFor="data">Data do fechamento</label>
          <input
            id="data"
            name="data"
            type="date"
            value={data}
            onChange={(event) => setData(event.target.value)}
            className="mt-2 block w-full min-w-0 rounded-lg border border-slate-300 p-3"
            disabled={dataEmEdicao !== null}
            required
          />

        </div>
        {[
          { id: 'dinheiro', label: 'Dinheiro', valor: dinheiro, alterar: setDinheiro },
          { id: 'pix', label: 'Pix', valor: pix, alterar: setPix },
          { id: 'cartao', label: 'Cart\u00e3o', valor: cartao, alterar: setCartao },
        ].map((campo) => (
          <div key={campo.id}>
            <label htmlFor={campo.id} className="mt-4 block">{campo.label} (R$)</label>
            <input
              ref={campo.id === 'dinheiro' ? dinheiroInput : undefined}
              id={campo.id}
              name={campo.id}
              type="number"
              min="0"
              step="0.01"
              value={campo.valor}
              onChange={(event) => campo.alterar(event.target.value)}
              className="mt-2 block w-full min-w-0 rounded-lg border border-slate-300 p-3"
              required
            />
          </div>
        ))}
        <div className="sm:col-span-3">
          <p className="mt-6 rounded-xl bg-slate-50 p-4 text-lg font-semibold">
            Total do fechamento:{' '}
            <output>
              {total === null ? 'Confira os valores informados' : moeda(total)}
            </output>
          </p>

          {erro && (
            <p role="alert" className="mt-4 text-red-700">{erro}</p>
          )}
          {duplicado && (
            <button type="button" className="secondary-button mt-3" onClick={() => iniciarEdicao(duplicado)}>
              Editar fechamento de {duplicado.data.split('-').reverse().join('/')}
            </button>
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
        </div>
      </form>

    </section>
  )
}
