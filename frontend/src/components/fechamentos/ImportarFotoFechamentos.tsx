import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import BarraAjusteLoteFoto from '../BarraAjusteLoteFoto'
import Icon from '../Icon'
import PainelDicaFotoIa from '../PainelDicaFotoIa'
import { criarFechamento } from '../../services/fechamentosApi'
import { lerFotoFechamentos } from '../../services/leitorFotoApi'
import type { Fechamento } from '../../types/fechamentos'
import { anoMesValido, aplicarAnoEmData, aplicarMesAnoEmData } from '../../utils/datasLote'
import { dataValida, moeda, paraCentavos, somarCentavos } from '../../utils/financeiro'
import { comprimirImagemParaBase64 } from '../../utils/imagemFoto'
import ItemConferenciaFechamento, { type RascunhoFechamento } from './ItemConferenciaFechamento'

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
  const [mostrarDicaIa, setMostrarDicaIa] = useState(false)
  const [mesReferenciaIa, setMesReferenciaIa] = useState('')
  const [contextoIa, setContextoIa] = useState('')
  const [anoLote, setAnoLote] = useState(String(new Date().getFullYear() - 1))
  const [mesLote, setMesLote] = useState('')
  const cameraRef = useRef<HTMLInputElement>(null)
  const galeriaRef = useRef<HTMLInputElement>(null)

  const datasOcupadas = new Set(fechamentosExistentes.map((f) => f.data))

  function aplicarDatasEmLote(transformar: (dataAtual: string) => string) {
    setErro('')
    setRascunhos((atuais) => {
      const vistas = new Set<string>()
      return atuais.map((item) => {
        const novaData = transformar(item.data)
        const livre = dataValida(novaData) && !datasOcupadas.has(novaData) && !vistas.has(novaData)
        if (dataValida(novaData)) vistas.add(novaData)
        return { ...item, data: novaData, selecionado: livre }
      })
    })
  }

  function aplicarAnoEmTodos() {
    const ano = Number(anoLote)
    if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) {
      setErro('Informe um ano válido entre 2000 e 2100.')
      return
    }
    aplicarDatasEmLote((data) => aplicarAnoEmData(data, ano))
  }

  function aplicarMesEmTodos() {
    if (!anoMesValido(mesLote)) {
      setErro('Escolha um mês/ano válido para aplicar no lote.')
      return
    }
    aplicarDatasEmLote((data) => aplicarMesAnoEmData(data, mesLote))
  }

  async function processarArquivo(event: ChangeEvent<HTMLInputElement>) {
    const arquivo = event.target.files?.[0]
    event.target.value = ''
    if (!arquivo || lendo || salvandoLote) return

    setErro('')
    setLendo(true)
    try {
      const { mimeType, base64 } = await comprimirImagemParaBase64(arquivo)
      const sugestoes = await lerFotoFechamentos(mimeType, base64, {
        ...(anoMesValido(mesReferenciaIa) ? { mesReferencia: mesReferenciaIa } : {}),
        ...(contextoIa.trim() ? { contexto: contextoIa.trim() } : {}),
      })
      if (sugestoes.length === 0) {
        setErro('Não encontramos datas e valores legíveis nessa foto. Tente aproximar mais a câmera.')
        return
      }
      const vistasNaFoto = new Set<string>()
      setNotificarAoSalvar(sugestoes.length === 1)
      if (!mesLote && anoMesValido(mesReferenciaIa)) {
        setMesLote(mesReferenciaIa)
      }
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
        const criado = item.apenasTotal
          ? await criarFechamento(
              {
                data: item.data,
                dinheiroCentavos: paraCentavos(item.totalTexto.trim())!,
                pixCentavos: 0,
                cartaoCentavos: 0,
                apenasTotal: true,
              },
              { notificar: notificarAoSalvar },
            )
          : await criarFechamento(
              {
                data: item.data,
                dinheiroCentavos: parcelaOpcionalCentavos(item.dinheiroTexto)!,
                pixCentavos: parcelaOpcionalCentavos(item.pixTexto)!,
                cartaoCentavos: parcelaOpcionalCentavos(item.cartaoTexto)!,
              },
              { notificar: notificarAoSalvar },
            )
        salvos.push(criado)
      } catch {
        restantes.push(item)
      }
    }

    setSalvandoLote(false)
    if (salvos.length > 0) onImportado(salvos)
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
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden"
            onChange={(e) => void processarArquivo(e)} />
          <input ref={galeriaRef} type="file" accept="image/*" className="hidden"
            onChange={(e) => void processarArquivo(e)} />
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

          <PainelDicaFotoIa
            aberto={mostrarDicaIa}
            onAlternar={() => setMostrarDicaIa((atual) => !atual)}
            mesReferencia={mesReferenciaIa}
            onMudarMes={setMesReferenciaIa}
            contexto={contextoIa}
            onMudarContexto={setContextoIa}
            desabilitado={lendo || salvandoLote}
            placeholderContexto="Ex.: folha de dezembro de 2025, só valor total"
            tema="escuro"
          />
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

          <BarraAjusteLoteFoto
            titulo="Ajustar datas em lote (mantém o dia de cada linha)"
            anoLote={anoLote}
            onMudarAno={setAnoLote}
            onAplicarAno={aplicarAnoEmTodos}
            mesLote={mesLote}
            onMudarMes={setMesLote}
            onAplicarMes={aplicarMesEmTodos}
            rotuloMes="Mês/ano"
            textoBotaoMes="Aplicar mês/ano em todos"
            desabilitado={salvandoLote}
          />

          <ul className="mt-4 space-y-3">
            {rascunhos.map((item) => (
              <ItemConferenciaFechamento
                key={item.chave}
                item={item}
                jaExiste={datasOcupadas.has(item.data)}
                totalCalculado={totalItemCentavos(item)}
                desabilitado={salvandoLote}
                onAtualizar={atualizarItem}
                onAlterarData={alterarDataItem}
                onAlternarModo={alternarModoItem}
              />
            ))}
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
              {salvandoLote ? 'Salvando fechamentos…' : `Confirmar e salvar (${marcados.length})`}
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
