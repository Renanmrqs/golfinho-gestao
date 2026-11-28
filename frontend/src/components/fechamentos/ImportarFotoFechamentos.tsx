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
  onImportado: (quantidade: number) => void
}

export default function ImportarFotoFechamentos({
  fechamentosExistentes,
  onImportado,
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
            dinheiroTexto: (item.dinheiroCentavos / 100).toFixed(2),
            pixTexto: (item.pixCentavos / 100).toFixed(2),
            cartaoTexto: (item.cartaoCentavos / 100).toFixed(2),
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

  function totalItemCentavos(item: RascunhoFechamento): number | null {
    if (item.apenasTotal) return paraCentavos(item.totalTexto)
    const d = paraCentavos(item.dinheiroTexto)
    const p = paraCentavos(item.pixTexto)
    const c = paraCentavos(item.cartaoTexto)
    if (d === null || p === null || c === null) return null
    return somarCentavos([d, p, c])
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
    let salvos = 0
    const restantes: RascunhoFechamento[] = []

    for (const item of rascunhos) {
      if (!item.selecionado) {
        restantes.push(item)
        continue
      }
      try {
        if (item.apenasTotal) {
          const total = paraCentavos(item.totalTexto)!
          await criarFechamento(
            {
              data: item.data,
              dinheiroCentavos: total,
              pixCentavos: 0,
              cartaoCentavos: 0,
              apenasTotal: true,
            },
            { notificar: notificarAoSalvar },
          )
        } else {
          await criarFechamento(
            {
              data: item.data,
              dinheiroCentavos: paraCentavos(item.dinheiroTexto)!,
              pixCentavos: paraCentavos(item.pixTexto)!,
              cartaoCentavos: paraCentavos(item.cartaoTexto)!,
            },
            { notificar: notificarAoSalvar },
          )
        }
        salvos++
      } catch {
        restantes.push(item)
      }
    }

    setSalvandoLote(false)
    if (salvos > 0) {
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
    <section className="card mt-6 border-teal-200/80 bg-gradient-to-br from-white to-teal-50/40">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold tracking-wider text-teal-800 uppercase">
            Importar do papel (IA)
          </p>
          <h2 className="mt-0.5">Ler fechamentos por foto do caderno</h2>
          <p className="mt-1 text-sm text-muted">
            Tire 1 foto de uma página com várias datas e totais; datas já cadastradas são desmarcadas sozinhas.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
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
            className="secondary-button"
            disabled={lendo || salvandoLote}
            onClick={() => cameraRef.current?.click()}
          >
            <Icon name="camera" />
            {lendo ? 'Lendo página…' : 'Tirar foto'}
          </button>
          <button
            type="button"
            className="secondary-button"
            disabled={lendo || salvandoLote}
            onClick={() => galeriaRef.current?.click()}
          >
            Escolher da galeria
          </button>
        </div>
      </div>

      {erro && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {erro}
        </p>
      )}

      {rascunhos.length > 0 && (
        <div className="mt-5 border-t border-slate-200 pt-5">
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
                      <input
                        type="date"
                        value={item.data}
                        disabled={salvandoLote}
                        onChange={(e) => atualizarItem(item.chave, { data: e.target.value })}
                        className="form-input mt-0 w-40 py-2 text-sm"
                        aria-label="Data do fechamento lido"
                      />
                      <span className="soft-badge">
                        {item.apenasTotal ? 'Caderno · só total' : 'Detalhado'}
                      </span>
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
                      <div className="grid w-full gap-2 sm:w-auto sm:grid-cols-3">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.dinheiroTexto}
                          disabled={salvandoLote}
                          onChange={(e) => atualizarItem(item.chave, { dinheiroTexto: e.target.value })}
                          placeholder="Dinheiro"
                          className="form-input tabular mt-0 py-1.5 text-sm"
                          aria-label="Dinheiro lido"
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.pixTexto}
                          disabled={salvandoLote}
                          onChange={(e) => atualizarItem(item.chave, { pixTexto: e.target.value })}
                          placeholder="Pix"
                          className="form-input tabular mt-0 py-1.5 text-sm"
                          aria-label="Pix lido"
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.cartaoTexto}
                          disabled={salvandoLote}
                          onChange={(e) => atualizarItem(item.chave, { cartaoTexto: e.target.value })}
                          placeholder="Cartão"
                          className="form-input tabular mt-0 py-1.5 text-sm"
                          aria-label="Cartão lido"
                        />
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
