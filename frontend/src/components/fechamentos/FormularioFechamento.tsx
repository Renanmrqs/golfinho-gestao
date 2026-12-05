import Icon from '../Icon'
import CampoObservacaoFechamento from './CampoObservacaoFechamento'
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
  onSalvo: (fechamentoSalvo?: Fechamento) => void
  fechamentoInicial: Fechamento | null
  onEdicaoAlterada: (id: string | null) => void
  onCancelarEdicao?: () => void
}

export default function FormularioFechamento({
  onSalvo, fechamentoInicial, onEdicaoAlterada, onCancelarEdicao,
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
  const [observacao, setObservacao] = useState(fechamentoInicial?.observacao ?? '')
  const marcarBase = useFormularioProtegido([
    data,
    apenasTotal ? '1' : '0',
    totalUnico,
    dinheiro,
    pix,
    cartao,
    observacao,
  ])
  const confirmarDescarte = useConfirmarDescarte()
  const [registroEmEdicao, setRegistroEmEdicao] = useState<Fechamento | null>(fechamentoInicial)
  const [notificar, setNotificar] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [duplicado, setDuplicado] = useState<Fechamento | null>(null)
  const secaoRef = useRef<HTMLElement>(null)
  const dinheiroInput = useRef<HTMLInputElement>(null)
  const totalUnicoInput = useRef<HTMLInputElement>(null)
  const parcelaOpcional = (texto: string) => {
    const limpo = texto.trim()
    return limpo === '' ? 0 : paraCentavos(limpo)
  }
  const parcelas = [dinheiro, pix, cartao].map(parcelaOpcional)
  const totalReferenciaUnico = paraCentavos(totalUnico.trim())
  const total = apenasTotal
    ? (totalUnico.trim() === '' ? 0 : totalReferenciaUnico)
    : (parcelas.some((valor) => valor === null) ? null : somarCentavos(parcelas as number[]))

  useEffect(() => {
    if (!fechamentoInicial) return
    secaoRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
    const alvo = fechamentoInicial.apenasTotal ? totalUnicoInput.current : dinheiroInput.current
    alvo?.focus({ preventScroll: true })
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
      const valorUnico = paraCentavos(totalUnico.trim())
      if (valorUnico === null) {
        setErro('Informe o faturamento total com um valor válido não negativo.')
        return
      }
      dinheiroCentavos = valorUnico
    } else {
      if ([dinheiro, pix, cartao].every((texto) => texto.trim() === '')) {
        setErro('Informe pelo menos um valor em Dinheiro, Pix ou Cartão.')
        return
      }
      const d = parcelaOpcional(dinheiro)
      const p = parcelaOpcional(pix)
      const c = parcelaOpcional(cartao)
      if (d === null || p === null || c === null || total === null) {
        setErro('Preencha os valores com números não negativos de até duas casas decimais, dentro do limite permitido.')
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
      let salvo: Fechamento
      if (editando) {
        salvo = await editarFechamento(
          registroEmEdicao.id,
          registroEmEdicao.versao,
          {
            data,
            dinheiroCentavos,
            pixCentavos,
            cartaoCentavos,
            apenasTotal,
            observacao,
          },
          { notificar },
        )
      } else {
        salvo = await criarFechamento(
          {
            data,
            dinheiroCentavos,
            pixCentavos,
            cartaoCentavos,
            ...(apenasTotal ? { apenasTotal: true } : {}),
            ...(observacao.trim() ? { observacao: observacao.trim() } : {}),
          },
          { notificar },
        )
      }

      const manterApenasTotal = editando ? false : apenasTotal
      marcarBase(['', manterApenasTotal ? '1' : '0', '', '', '', '', ''])
      if (editando) setApenasTotal(false)
      setRegistroEmEdicao(null)
      onEdicaoAlterada(null)
      setData('')
      setTotalUnico('')
      setDinheiro('')
      setPix('')
      setCartao('')
      setObservacao('')
      setErro('')
      onSalvo(salvo)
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
      fechamento.observacao ?? '',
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
    setObservacao(valoresTexto[6])
    setErro('')
    setMensagem('')
    secaoRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
    requestAnimationFrame(() => {
      const alvo = ehTotalUnico ? totalUnicoInput.current : dinheiroInput.current
      alvo?.focus({ preventScroll: true })
    })
  }

  function cancelarEdicao() {
    marcarBase(['', '0', '', '', '', '', ''])
    setApenasTotal(false)
    onEdicaoAlterada(null)
    setDuplicado(null)
    setRegistroEmEdicao(null)
    setData('')
    setTotalUnico('')
    setDinheiro('')
    setPix('')
    setCartao('')
    setObservacao('')
    setErro('')
    setMensagem('')
    onCancelarEdicao?.()
  }

  return (
    <section ref={secaoRef} className="card mt-7">
      <span className="empty-icon">
        <Icon name="fechamentos" />
      </span>
      <h2>{registroEmEdicao !== null ? 'Editar fechamento' : 'Registrar fechamento'}</h2>
      {registroEmEdicao !== null && (
        <p className="mt-1.5 text-sm font-medium text-teal-800">
          Editando o lançamento de <strong>{registroEmEdicao.data.split('-').reverse().join('/')}</strong> — você pode alterar a data, o modo ou os valores abaixo.
        </p>
      )}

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
              onClick={() => {
                if (!apenasTotal && totalUnico.trim() === '' && total !== null && total > 0) {
                  setTotalUnico((total / 100).toFixed(2))
                }
                setApenasTotal(true)
              }}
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
              ref={totalUnicoInput}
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
              Ideal para lançar anotações do caderno que não separam Pix, Cartão e Dinheiro. Você também pode alternar acima para detalhar os canais.
            </p>
          </div>
        ) : (
          <>
            {registroEmEdicao?.apenasTotal && totalReferenciaUnico !== null && totalReferenciaUnico > 0 && (
              <p className="mt-4 rounded-lg border border-teal-200 bg-teal-50/60 px-3.5 py-2.5 text-xs text-slate-700 sm:col-span-3">
                Total registrado antes no caderno: <strong className="tabular">{moeda(totalReferenciaUnico)}</strong>. Preencha abaixo os canais usados no dia (campos em branco entram como R$ 0,00).
              </p>
            )}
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
                  placeholder="0,00"
                  value={campo.valor}
                  onChange={(event) => campo.alterar(event.target.value)}
                  className="form-input"
                  disabled={salvando}
                />
              </div>
            ))}
          </>
        )}
        <div className="sm:col-span-3">
          <p className="mt-6 rounded-xl bg-slate-50 p-4 text-lg font-semibold">
            Total do fechamento:{' '}
            <output>
              {total === null ? 'Confira os valores informados' : moeda(total)}
            </output>
          </p>

          <CampoObservacaoFechamento
            valor={observacao}
            onAlterar={setObservacao}
            desabilitado={salvando}
          />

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
