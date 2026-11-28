import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import Icon from '../Icon'
import { criarDespesa } from '../../services/despesasApi'
import { lerFotoDespesas } from '../../services/leitorFotoApi'
import { dataValida, moeda, paraCentavos, somarCentavos } from '../../utils/financeiro'
import { comprimirImagemParaBase64 } from '../../utils/imagemFoto'

type RascunhoDespesa = {
  chave: string
  selecionado: boolean
  data: string
  descricao: string
  valorTexto: string
}

type ImportarFotoDespesasProps = {
  onImportado: (quantidade: number) => void
}

export default function ImportarFotoDespesas({ onImportado }: ImportarFotoDespesasProps) {
  const [lendo, setLendo] = useState(false)
  const [salvandoLote, setSalvandoLote] = useState(false)
  const [erro, setErro] = useState('')
  const [rascunhos, setRascunhos] = useState<RascunhoDespesa[]>([])
  const cameraRef = useRef<HTMLInputElement>(null)
  const galeriaRef = useRef<HTMLInputElement>(null)

  async function processarArquivo(event: ChangeEvent<HTMLInputElement>) {
    const arquivo = event.target.files?.[0]
    event.target.value = ''
    if (!arquivo || lendo || salvandoLote) return

    setErro('')
    setLendo(true)
    try {
      const { mimeType, base64 } = await comprimirImagemParaBase64(arquivo)
      const sugestoes = await lerFotoDespesas(mimeType, base64)
      if (sugestoes.length === 0) {
        setErro('Não encontramos despesas legíveis nessa foto. Tente aproximar mais a câmera.')
        return
      }
      setRascunhos(
        sugestoes.map((item, idx) => ({
          chave: `${idx}-${item.data}`,
          selecionado: true,
          data: item.data,
          descricao: item.descricao,
          valorTexto: (item.valorCentavos / 100).toFixed(2),
        })),
      )
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : 'Falha ao ler a foto.')
    } finally {
      setLendo(false)
    }
  }

  function atualizarItem(chave: string, mudanca: Partial<RascunhoDespesa>) {
    setRascunhos((atuais) =>
      atuais.map((item) => (item.chave === chave ? { ...item, ...mudanca } : item)),
    )
  }

  const marcados = rascunhos.filter((item) => item.selecionado)
  const totalMarcado = somarCentavos(
    marcados.map((item) => paraCentavos(item.valorTexto) ?? 0),
  )

  async function confirmarImportacao() {
    if (marcados.length === 0 || salvandoLote) return
    for (const item of marcados) {
      const centavos = paraCentavos(item.valorTexto)
      if (!dataValida(item.data) || !item.descricao.trim() || centavos === null) {
        setErro('Confira data, descrição e valor de todos os itens marcados antes de salvar.')
        return
      }
    }

    setErro('')
    setSalvandoLote(true)
    let salvos = 0
    const restantes: RascunhoDespesa[] = []

    for (const item of rascunhos) {
      if (!item.selecionado) {
        restantes.push(item)
        continue
      }
      try {
        await criarDespesa({
          data: item.data,
          descricao: item.descricao.trim(),
          valorCentavos: paraCentavos(item.valorTexto)!,
        })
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
      setErro('Alguns itens não puderam ser salvos e permaneceram na lista para conferência.')
    } else {
      setRascunhos([])
    }
  }

  return (
    <section className="card mt-6 border-teal-200/80 bg-gradient-to-br from-white to-teal-50/40">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold tracking-wider text-teal-800 uppercase">
            Atalho por câmera (IA)
          </p>
          <h2 className="mt-0.5">Ler despesas por foto do caderno ou cupom</h2>
          <p className="mt-1 text-sm text-muted">
            Tire foto da folha anotada à mão ou de uma nota; você confere tudo na tela antes de salvar.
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
            {lendo ? 'Lendo foto…' : 'Tirar foto'}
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
              Conferência antes de salvar ({marcados.length} de {rascunhos.length} marcados)
            </h3>
            {totalMarcado !== null && (
              <span className="tabular text-sm font-bold text-teal-900">
                Soma marcada: {moeda(totalMarcado)}
              </span>
            )}
          </div>

          <ul className="mt-4 space-y-3">
            {rascunhos.map((item) => (
              <li
                key={item.chave}
                className="grid items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:grid-cols-[auto_150px_1fr_130px]"
              >
                <input
                  type="checkbox"
                  checked={item.selecionado}
                  disabled={salvandoLote}
                  onChange={(e) => atualizarItem(item.chave, { selecionado: e.target.checked })}
                  aria-label={`Selecionar ${item.descricao}`}
                  className="h-5 w-5 accent-teal-700"
                />
                <input
                  type="date"
                  value={item.data}
                  disabled={salvandoLote}
                  onChange={(e) => atualizarItem(item.chave, { data: e.target.value })}
                  className="form-input mt-0 py-2 text-sm"
                  aria-label="Data da despesa lida"
                />
                <input
                  type="text"
                  maxLength={160}
                  value={item.descricao}
                  disabled={salvandoLote}
                  onChange={(e) => atualizarItem(item.chave, { descricao: e.target.value })}
                  className="form-input mt-0 py-2 text-sm"
                  aria-label="Descrição da despesa lida"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={item.valorTexto}
                  disabled={salvandoLote}
                  onChange={(e) => atualizarItem(item.chave, { valorTexto: e.target.value })}
                  className="form-input tabular mt-0 py-2 text-sm"
                  aria-label="Valor em reais da despesa lida"
                />
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              className="primary-button mt-0"
              disabled={salvandoLote || marcados.length === 0}
              onClick={() => void confirmarImportacao()}
            >
              {salvandoLote
                ? 'Salvando despesas…'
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
