import Icon from '../Icon'
import { useFormularioProtegido, useConfirmarDescarte } from '../../hooks/SessaoNavegacao'
import { useEffect, useRef, useState } from 'react'
import { dataValida, paraCentavos, somarCentavos, moeda } from '../../utils/financeiro'
import type { FormEvent } from 'react'
import type { Fechamento } from '../../types/fechamentos'
import { ErroApiFinanceira } from '../../services/apiFinanceira'
import {
  buscarFechamentoPorData,
  criarFechamento,
  editarFechamento,
} from '../../services/fechamentosApi'

type FormularioFechamentoProps = {
  onSalvo: () => void
  fechamentoInicial: Fechamento | null
  onEdicaoAlterada: (id: string | null) => void
}

export default function FormularioFechamento({
  onSalvo, fechamentoInicial, onEdicaoAlterada,
}: FormularioFechamentoProps) {
  // O App troca a key quando muda entre cadastro novo e um registro selecionado.
  const inicialApenasTotal = Boolean(fechamentoInicial?.apenasTotal)
  const [apenasTotal, setApenasTotal] = useState(inicialApenasTotal)
  const [data, setData] = useState(fechamentoInicial?.data ?? '')
  const [totalUnico, setTotalUnico] = useState(
    fechamentoInicial && inicialApenasTotal
      ? ((fechamentoInicial.dinheiroCentavos + fechamentoInicial.pixCentavos + fechamentoInicial.cartaoCentavos) / 100).toFixed(2)
      : ''
  )
  const [dinheiro, setDinheiro] = useState(
    fechamentoInicial && !inicialApenasTotal ? (fechamentoInicial.dinheiroCentavos / 100).toFixed(2) : ''
  )
  const [pix, setPix] = useState(
    fechamentoInicial && !inicialApenasTotal ? (fechamentoInicial.pixCentavos / 100).toFixed(2) : ''
  )
  const [cartao, setCartao] = useState(
    fechamentoInicial && !inicialApenasTotal ? (fechamentoInicial.cartaoCentavos / 100).toFixed(2) : ''
  )
  const marcarBase = useFormularioProtegido([
    data,
    apenasTotal ? '1' : '0',
    totalUnico,
    dinheiro,
    pix,
    cartao,
  ])
  const confirmarDescarte = useConfirmarDescarte()
  const [registroEmEdicao, setRegistroEmEdicao] = useState<Fechamento | null>(fechamentoInicial)
  const [notificar, setNotificar] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [duplicado, setDuplicado] = useState<Fechamento | null>(null)
  const dinheiroInput = useRef<HTMLInputElement>(null)
  const parcelas = [dinheiro, pix, cartao].map((texto) => texto === '' ? 0 : paraCentavos(texto))
  const total = apenasTotal
    ? (totalUnico === '' ? 0 : paraCentavos(totalUnico))
    : (parcelas.some((valor) => valor === null) ? null : somarCentavos(parcelas as number[]))

  useEffect(() => {
    if (fechamentoInicial) dinheiroInput.current?.focus()
  }, [fechamentoInicial])

  async function salvarFechamento(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (salvando) return
    setMensagem('')
    setDuplicado(null)

    if (!dataValida(data)) {
      setErro('Informe uma data válida para o fechamento.')
      return
    }

    let dinheiroCentavos = 0
    let pixCentavos = 0
    let cartaoCentavos = 0

    if (apenasTotal) {
      const valorUnico = paraCentavos(totalUnico)
      if (valorUnico === null) {
        setErro('Informe o faturamento total com um valor válido não negativo.')
        return
      }
      dinheiroCentavos = valorUnico
    } else {
      const d = paraCentavos(dinheiro)
      const p = paraCentavos(pix)
      const c = paraCentavos(cartao)
      if (d === null || p === null || c === null || total === null) {
        setErro('Preencha os três valores com números não negativos de até duas casas decimais, dentro do limite permitido.')
        return
      }
      dinheiroCentavos = d
      pixCentavos = p
      cartaoCentavos = c
    }

    const editando = registroEmEdicao !== null

    setErro('')
    setSalvando(true)

    try {
      if (editando) {
        await editarFechamento(
          registroEmEdicao.id,
          registroEmEdicao.versao,
          {
            data,
            dinheiroCentavos,
            pixCentavos,
            cartaoCentavos,
            apenasTotal,
          },
          { notificar },
        )
      } else {
        await criarFechamento(
          {
            data,
            dinheiroCentavos,
            pixCentavos,
            cartaoCentavos,
            ...(apenasTotal ? { apenasTotal: true } : {}),
          },
          { notificar },
        )
      }

      marcarBase(['', apenasTotal ? '1' : '0', '', '', '', ''])
      setRegistroEmEdicao(null)
      onEdicaoAlterada(null)
      setData('')
      setTotalUnico('')
      setDinheiro('')
      setPix('')
      setCartao('')
      setErro('')
      onSalvo()
      setMensagem(editando ? 'Fechamento atualizado.' : 'Fechamento salvo.')
    } catch (causa) {
      if (!editando && causa instanceof ErroApiFinanceira && causa.status === 409) {
        onSalvo()
        try {
          const existente = await buscarFechamentoPorData(data)
          setDuplicado(existente)
          setErro(
            existente
              ? 'Já existe um fechamento nesta data. Abra o registro salvo para editar.'
              : causa.message,
          )
        } catch {
          setErro(causa.message)
        }
        return
      }
      if (
        editando &&
        causa instanceof ErroApiFinanceira &&
        (causa.status === 404 || causa.status === 409)
      ) {
        onSalvo()
      }
      setErro(
        causa instanceof Error
          ? causa.message
          : 'Não foi possível salvar o fechamento. Tente novamente.',
      )
    } finally {
      setSalvando(false)
    }
  }

  function iniciarEdicao(fechamento: Fechamento) {
    if (!confirmarDescarte()) return
    const ehTotalUnico = Boolean(fechamento.apenasTotal)
    const totalFormatado = ((fechamento.dinheiroCentavos + fechamento.pixCentavos + fechamento.cartaoCentavos) / 100).toFixed(2)
    const valoresTexto = [
      fechamento.data,
      ehTotalUnico ? '1' : '0',
      ehTotalUnico ? totalFormatado : '',
      ehTotalUnico ? '' : (fechamento.dinheiroCentavos / 100).toFixed(2),
      ehTotalUnico ? '' : (fechamento.pixCentavos / 100).toFixed(2),
      ehTotalUnico ? '' : (fechamento.cartaoCentavos / 100).toFixed(2),
    ]
    marcarBase(valoresTexto)
    onEdicaoAlterada(fechamento.id)
    setDuplicado(null)
    setRegistroEmEdicao(fechamento)
    setApenasTotal(ehTotalUnico)
    setData(valoresTexto[0])
    setTotalUnico(valoresTexto[2])
    setDinheiro(valoresTexto[3])
    setPix(valoresTexto[4])
    setCartao(valoresTexto[5])
    setErro('')
    setMensagem('')
  }

  function cancelarEdicao() {
    marcarBase(['', apenasTotal ? '1' : '0', '', '', '', ''])
    onEdicaoAlterada(null)
    setDuplicado(null)
    setRegistroEmEdicao(null)
    setData('')
    setTotalUnico('')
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
      <h2>{registroEmEdicao !== null ? 'Editar fechamento' : 'Registrar fechamento'}</h2>

      <form className="mt-6 grid gap-x-5 sm:grid-cols-3" onSubmit={(event) => void salvarFechamento(event)}>
        <div className="sm:col-span-3">
          <label htmlFor="data">Data do fechamento</label>
          <input
            id="data"
            name="data"
            type="date"
            value={data}
            onChange={(event) => setData(event.target.value)}
            className="form-input"
            disabled={salvando}
            required
          />
        </div>

        <div className="mt-5 sm:col-span-3" role="group" aria-label="Modo de preenchimento do fechamento">
          <p className="text-xs font-bold tracking-wider text-muted uppercase">Modo de registro</p>
          <div className="mt-2 flex flex-wrap gap-2.5">
            <button
              type="button"
              className={`secondary-button ${!apenasTotal ? 'active-filter' : ''}`}
              aria-pressed={!apenasTotal}
              disabled={salvando}
              onClick={() => setApenasTotal(false)}
            >
              Detalhado (Dinheiro + Pix + Cartão)
            </button>
            <button
              type="button"
              className={`secondary-button ${apenasTotal ? 'active-filter' : ''}`}
              aria-pressed={apenasTotal}
              disabled={salvando}
              onClick={() => setApenasTotal(true)}
            >
              Só o total (caderno)
            </button>
          </div>
        </div>

        {apenasTotal ? (
          <div className="sm:col-span-3">
            <label htmlFor="total-unico" className="mt-4 block">
              Faturamento total do dia (R$)
            </label>
            <input
              id="total-unico"
              name="total-unico"
              type="number"
              min="0"
              step="0.01"
              value={totalUnico}
              onChange={(event) => setTotalUnico(event.target.value)}
              placeholder="Ex.: 2840.00"
              className="form-input"
              disabled={salvando}
              required
            />
            <p className="mt-2 text-xs text-muted">
              Ideal para lançar anotações do caderno que não separam Pix, Cartão e Dinheiro.
            </p>
          </div>
        ) : (
          [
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
                className="form-input"
                disabled={salvando}
                required
              />
            </div>
          ))
        )}
        <div className="sm:col-span-3">
          <p className="mt-6 rounded-xl bg-slate-50 p-4 text-lg font-semibold">
            Total do fechamento:{' '}
            <output>
              {total === null ? 'Confira os valores informados' : moeda(total)}
            </output>
          </p>

          <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={notificar}
              disabled={salvando}
              onChange={(event) => setNotificar(event.target.checked)}
              className="h-4.5 w-4.5 accent-teal-700"
            />
            Enviar notificação deste fechamento nos celulares da equipe
          </label>

          {erro && (
            <p role="alert" className="mt-4 text-red-700">{erro}</p>
          )}
          {duplicado && (
            <button
              type="button"
              className="secondary-button mt-3"
              disabled={salvando}
              onClick={() => iniciarEdicao(duplicado)}
            >
              Editar fechamento de {duplicado.data.split('-').reverse().join('/')}
            </button>
          )}
          {mensagem && (
            <p role="status" className="mt-4 text-ocean">{mensagem}</p>
          )}

          <button type="submit" className="primary-button" disabled={salvando}>
            {salvando
              ? 'Salvando...'
              : registroEmEdicao !== null
                ? 'Salvar alterações'
                : 'Salvar fechamento'}
          </button>
          {registroEmEdicao !== null && (
            <button
              type="button"
              className="secondary-button mt-3"
              disabled={salvando}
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
