import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import Icon from '../Icon'
import { criarFechamento } from '../../services/fechamentosApi'
import { lerFotoFechamentos } from '../../services/leitorFotoApi'
import type { Fechamento } from '../../types/fechamentos'
import { dataValida, moeda, paraCentavos, somarCentavos } from '../../utils/financeiro'
import { comprimirImagemParaBase64 } from '../../utils/imagemFoto'

type RascunhoFechamento = {
  chave: string
  selecionado: boolean
  apenasTotal: boolean
  data: string
  totalTexto: string
  dinheiroTexto: string
  pixTexto: string
  cartaoTexto: string
}

type ImportarFotoFechamentosProps = {
  fechamentosExistentes: readonly Fechamento[]
  onImportado: (salvos: Fechamento[]) => void
  formularioManualAberto: boolean
  onAlternarFormularioManual: () => void
  onAbrirMenu?: () => void
}

export default function ImportarFotoFechamentos({
  fechamentosExistentes,
  onImportado,
  formularioManualAberto,
  onAlternarFormularioManual,
  onAbrirMenu,
}: ImportarFotoFechamentosProps) {
  const [lendo, setLendo] = useState(false)
  const [salvandoLote, setSalvandoLote] = useState(false)
  const [notificarAoSalvar, setNotificarAoSalvar] = useState(true)
  const [erro, setErro] = useState('')
  const [rascunhos, setRascunhos] = useState<RascunhoFechamento[]>([])
  const cameraRef = useRef<HTMLInputElement>(null)
  const galeriaRef = useRef<HTMLInputElement>(null)

  const datasOcupadas = new Set(fechamentosExistentes.map((f) => f.data))

  async function processarArquivo(event: ChangeEvent<HTMLInputElement>) {
    const arquivo = event.target.files?.[0]
    event.target.value = ''
    if (!arquivo || lendo || salvandoLote) return

    setErro('')
    setLendo(true)
    try {
      const { mimeType, base64 } = await comprimirImagemParaBase64(arquivo)
      const sugestoes = await lerFotoFechamentos(mimeType, base64)
      if (sugestoes.length === 0) {
        setErro('Não encontramos datas e valores legíveis nessa foto. Tente aproximar mais a câmera.')
        return
      }
      const vistasNaFoto = new Set<string>()
      setNotificarAoSalvar(sugestoes.length === 1)
      setRascunhos(
        sugestoes.map((item, idx) => {
          const repetida = datasOcupadas.has(item.data) || vistasNaFoto.has(item.data)
          vistasNaFoto.add(item.data)
          return {
            chave: `${idx}-${item.data}`,
            selecionado: !repetida,
            apenasTotal: item.apenasTotal,
            data: item.data,
            totalTexto: (item.totalCentavos / 100).toFixed(2),
            dinheiroTexto: item.apenasTotal ? '' : (item.dinheiroCentavos / 100).toFixed(2),
            pixTexto: item.apenasTotal ? '' : (item.pixCentavos / 100).toFixed(2),
            cartaoTexto: item.apenasTotal ? '' : (item.cartaoCentavos / 100).toFixed(2),
          }
        }),
      )
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : 'Falha ao ler a foto.')
    } finally {
      setLendo(false)
    }
  }

  function atualizarItem(chave: string, mudanca: Partial<RascunhoFechamento>) {
    setRascunhos((atuais) =>
      atuais.map((item) => (item.chave === chave ? { ...item, ...mudanca } : item)),
    )
  }

  function alterarDataItem(chave: string, novaData: string) {
    setRascunhos((atuais) => {
      const ocupadaNoLote = atuais.some(
        (outro) => outro.chave !== chave && outro.selecionado && outro.data === novaData,
      )
      const livre = dataValida(novaData) && !datasOcupadas.has(novaData) && !ocupadaNoLote
      return atuais.map((item) =>
        item.chave === chave ? { ...item, data: novaData, selecionado: livre } : item,
      )
    })
  }

  function parcelaOpcionalCentavos(texto: string): number | null {
    const limpo = texto.trim()
    return limpo === '' ? 0 : paraCentavos(limpo)
  }

  function totalItemCentavos(item: RascunhoFechamento): number | null {
    if (item.apenasTotal) return paraCentavos(item.totalTexto.trim())
    if ([item.dinheiroTexto, item.pixTexto, item.cartaoTexto].every((t) => t.trim() === '')) {
      return null
    }
    const d = parcelaOpcionalCentavos(item.dinheiroTexto)
    const p = parcelaOpcionalCentavos(item.pixTexto)
    const c = parcelaOpcionalCentavos(item.cartaoTexto)
    if (d === null || p === null || c === null) return null
    return somarCentavos([d, p, c])
  }

  function alternarModoItem(item: RascunhoFechamento) {
    if (item.apenasTotal) {
      atualizarItem(item.chave, { apenasTotal: false })
      return
    }
    const somaAtual = totalItemCentavos(item)
    atualizarItem(item.chave, {
      apenasTotal: true,
      ...(somaAtual !== null && somaAtual > 0
        ? { totalTexto: (somaAtual / 100).toFixed(2) }
        : {}),
    })
  }

  const marcados = rascunhos.filter((item) => item.selecionado)
  const somaMarcada = somarCentavos(marcados.map((item) => totalItemCentavos(item) ?? 0))

  async function confirmarImportacao() {
    if (marcados.length === 0 || salvandoLote) return
    const datasLote = new Set<string>()
    for (const item of marcados) {
      const total = totalItemCentavos(item)
      if (!dataValida(item.data) || total === null || total <= 0) {
        setErro('Confira as datas e os valores de todos os fechamentos marcados.')
        return
      }
      if (datasLote.has(item.data)) {
        setErro(`A data ${item.data.split('-').reverse().join('/')} está marcada duas vezes na lista.`)
        return
      }
      datasLote.add(item.data)
    }

    setErro('')
    setSalvandoLote(true)
    const salvos: Fechamento[] = []
    const restantes: RascunhoFechamento[] = []

    for (const item of rascunhos) {
      if (!item.selecionado) {
        restantes.push(item)
        continue
      }
      try {
        if (item.apenasTotal) {
          const total = paraCentavos(item.totalTexto.trim())!
          const criado = await criarFechamento(
            {
              data: item.data,
              dinheiroCentavos: total,
              pixCentavos: 0,
              cartaoCentavos: 0,
              apenasTotal: true,
            },
            { notificar: notificarAoSalvar },
          )
          salvos.push(criado)
        } else {
          const criado = await criarFechamento(
            {
              data: item.data,
              dinheiroCentavos: parcelaOpcionalCentavos(item.dinheiroTexto)!,
              pixCentavos: parcelaOpcionalCentavos(item.pixTexto)!,
              cartaoCentavos: parcelaOpcionalCentavos(item.cartaoTexto)!,
            },
            { notificar: notificarAoSalvar },
          )
          salvos.push(criado)
        }
      } catch {
        restantes.push(item)
      }
    }

    setSalvandoLote(false)
    if (salvos.length > 0) {
      onImportado(salvos)
    }
    if (restantes.some((r) => r.selecionado)) {
      setRascunhos(restantes)
      setErro('Algumas datas já existiam ou falharam ao salvar e permaneceram abertas abaixo.')
    } else {
      setRascunhos([])
    }
  }

  return (
    <section className="-mx-5 overflow-hidden border-b border-slate-200/90 bg-white shadow-sm sm:-mx-9 lg:mx-0 lg:rounded-3xl lg:border">
      <div className="bg-gradient-to-br from-[#0a2239] via-[#0e3252] to-[#134e6f] px-5 pt-5 pb-6 text-white sm:px-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-wider text-teal-200 uppercase">
              Fechamento do dia
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-white">Fechar caixa</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Tire uma foto do comprovante ou do caderno que o app já lê os valores.
            </p>
          </div>
          {onAbrirMenu && (
            <button
              type="button"
              onClick={onAbrirMenu}
              className="no-print flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/20 lg:hidden"
              aria-label="Abrir menu"
              title="Menu"
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-2.5">
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => void processarArquivo(e)}
          />
          <input
            ref={galeriaRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void processarArquivo(e)}
          />
          <button
            type="button"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-60"
            disabled={lendo || salvandoLote}
            onClick={() => cameraRef.current?.click()}
          >
            <Icon name="camera" className="h-5 w-5" />
            {lendo ? 'Lendo foto…' : 'Tirar foto do fechamento'}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className="rounded-xl bg-white/14 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-white/24 disabled:opacity-60"
              disabled={lendo || salvandoLote}
              onClick={() => galeriaRef.current?.click()}
            >
              Escolher da galeria
            </button>
            <button
              type="button"
              className="rounded-xl bg-white/14 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-white/24"
              onClick={onAlternarFormularioManual}
            >
              {formularioManualAberto ? 'Ocultar digitação' : 'Digitar valores'}
            </button>
          </div>
        </div>
      </div>

      {erro && (
        <p role="alert" className="px-5 py-4 text-sm text-red-700 sm:px-7">
          {erro}
        </p>
      )}

      {rascunhos.length > 0 && (
        <div className="px-5 py-5 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-extrabold text-slate-900">
              Conferência das datas lidas ({marcados.length} de {rascunhos.length} marcadas)
            </h3>
            {somaMarcada !== null && (
              <span className="tabular text-sm font-bold text-teal-900">
                Total marcado: {moeda(somaMarcada)}
              </span>
            )}
          </div>

          <ul className="mt-4 space-y-3">
            {rascunhos.map((item) => {
              const jaExiste = datasOcupadas.has(item.data)
              const totalCalculado = totalItemCentavos(item)
              const totalReferencia = paraCentavos(item.totalTexto.trim())
              return (
                <li
                  key={item.chave}
                  className="rounded-xl border border-slate-200 bg-white p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="checkbox"
                        checked={item.selecionado}
                        disabled={salvandoLote}
                        onChange={(e) => atualizarItem(item.chave, { selecionado: e.target.checked })}
                        aria-label={`Selecionar fechamento de ${item.data}`}
                        className="h-5 w-5 accent-teal-700"
                      />
                      <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                        Data
                        <input
                          type="date"
                          value={item.data}
                          disabled={salvandoLote}
                          onChange={(e) => alterarDataItem(item.chave, e.target.value)}
                          className="form-input mt-0 w-44 py-2 text-sm font-normal"
                          aria-label="Data do fechamento lido"
                        />
                      </label>
                      <span className="soft-badge">
                        {item.apenasTotal ? 'Caderno · só total' : 'Detalhado'}
                      </span>
                      <button
                        type="button"
                        disabled={salvandoLote}
                        onClick={() => alternarModoItem(item)}
                        className="text-xs font-bold text-ocean underline underline-offset-2 hover:text-teal-900"
                      >
                        {item.apenasTotal ? 'Detalhar Pix/Cartão/Dinheiro' : 'Usar só o total'}
                      </button>
                      {jaExiste && (
                        <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                          Data já cadastrada
                        </span>
                      )}
                    </div>

                    {item.apenasTotal ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-muted">Total (R$)</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.totalTexto}
                          disabled={salvandoLote}
                          onChange={(e) => atualizarItem(item.chave, { totalTexto: e.target.value })}
                          className="form-input tabular mt-0 w-36 py-2 text-sm"
                          aria-label="Valor total em reais"
                        />
                      </div>
                    ) : (
                      <div className="w-full pt-1">
                        <div className="grid gap-2.5 sm:grid-cols-3">
                          <label className="text-xs font-bold text-slate-700">
                            Dinheiro (R$)
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.dinheiroTexto}
                              disabled={salvandoLote}
                              onChange={(e) => atualizarItem(item.chave, { dinheiroTexto: e.target.value })}
                              placeholder="0,00"
                              className="form-input tabular mt-1 py-1.5 text-sm"
                              aria-label="Dinheiro lido"
                            />
                          </label>
                          <label className="text-xs font-bold text-slate-700">
                            Pix (R$)
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.pixTexto}
                              disabled={salvandoLote}
                              onChange={(e) => atualizarItem(item.chave, { pixTexto: e.target.value })}
                              placeholder="0,00"
                              className="form-input tabular mt-1 py-1.5 text-sm"
                              aria-label="Pix lido"
                            />
                          </label>
                          <label className="text-xs font-bold text-slate-700">
                            Cartão (R$)
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.cartaoTexto}
                              disabled={salvandoLote}
                              onChange={(e) => atualizarItem(item.chave, { cartaoTexto: e.target.value })}
                              placeholder="0,00"
                              className="form-input tabular mt-1 py-1.5 text-sm"
                              aria-label="Cartão lido"
                            />
                          </label>
                        </div>
                        <p className="mt-2 text-xs text-muted">
                          {totalReferencia !== null && totalReferencia > 0
                            ? `Total lido na foto: ${moeda(totalReferencia)} · `
                            : ''}
                          Soma preenchida:{' '}
                          <strong className="tabular text-slate-800">
                            {totalCalculado === null ? 'R$ 0,00' : moeda(totalCalculado)}
                          </strong>{' '}
                          (campos em branco contam como R$ 0,00).
                        </p>
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>

          <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={notificarAoSalvar}
              disabled={salvandoLote}
              onChange={(e) => setNotificarAoSalvar(e.target.checked)}
              className="h-4.5 w-4.5 accent-teal-700"
            />
            Enviar notificação nos celulares ao salvar
          </label>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              className="primary-button mt-0"
              disabled={salvandoLote || marcados.length === 0}
              onClick={() => void confirmarImportacao()}
            >
              {salvandoLote
                ? 'Salvando fechamentos…'
                : `Confirmar e salvar (${marcados.length})`}
            </button>
            <button
              type="button"
              className="secondary-button"
              disabled={salvandoLote}
              onClick={() => {
                setRascunhos([])
                setErro('')
              }}
            >
              Descartar leitura
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
