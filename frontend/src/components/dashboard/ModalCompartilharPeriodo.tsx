import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import {
  baixarArquivoPng,
  compartilharImagemFechamento,
  desenharCartaoResumoPeriodo,
  gerarArquivoPngComNome,
  montarUrlWhatsappTexto,
  type DadosCartaoPeriodo,
} from '../../utils/compartilharFechamento'

type ModalCompartilharPeriodoProps = {
  dados: DadosCartaoPeriodo
  textoResumo: string
  nomeArquivo: string
  onFechar: () => void
}

export default function ModalCompartilharPeriodo({
  dados,
  textoResumo,
  nomeArquivo,
  onFechar,
}: ModalCompartilharPeriodoProps) {
  const dialogoRef = useRef<HTMLDialogElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const botaoPrincipalRef = useRef<HTMLButtonElement>(null)
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [erro, setErro] = useState('')

  const urlWhatsappTexto = montarUrlWhatsappTexto(textoResumo)

  useEffect(() => {
    const dialogo = dialogoRef.current
    dialogo?.showModal()
    botaoPrincipalRef.current?.focus()
    return () => dialogo?.close()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    desenharCartaoResumoPeriodo(canvas, dados)
  }, [dados])

  async function enviarNoWhatsapp() {
    const canvas = canvasRef.current
    if (!canvas || enviando) return
    setEnviando(true)
    setErro('')
    setAviso('')
    try {
      const arquivo = await gerarArquivoPngComNome(canvas, nomeArquivo)
      const resultado = await compartilharImagemFechamento(arquivo)
      if (resultado === 'compartilhado') {
        setAviso('Imagem pronta e compartilhada!')
      } else if (resultado === 'fallback_download') {
        setAviso('Imagem PNG baixada neste aparelho. Anexe no WhatsApp ou use o resumo em texto abaixo.')
      }
    } catch (causa) {
      setErro(
        causa instanceof Error
          ? causa.message
          : 'Não foi possível compartilhar a imagem agora. Tente baixar o PNG.',
      )
    } finally {
      setEnviando(false)
    }
  }

  async function baixarPng() {
    const canvas = canvasRef.current
    if (!canvas || enviando) return
    setErro('')
    setAviso('')
    try {
      const arquivo = await gerarArquivoPngComNome(canvas, nomeArquivo)
      baixarArquivoPng(arquivo)
      setAviso('Imagem PNG salva no aparelho.')
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : 'Não foi possível baixar a imagem.')
    }
  }

  return (
    <dialog
      ref={dialogoRef}
      className="confirmation-dialog share-dialog"
      aria-labelledby="compartilhar-periodo-titulo"
      onCancel={(event) => {
        event.preventDefault()
        if (!enviando) onFechar()
      }}
      onClick={(event) => {
        if (event.target === dialogoRef.current && !enviando) onFechar()
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="compartilhar-periodo-titulo">Card do período para WhatsApp</h2>
          <p className="mt-1 text-sm text-muted">
            Confira o resumo em imagem e toque para enviar aos sócios.
          </p>
        </div>
        <button
          type="button"
          className="secondary-button shrink-0"
          style={{ minHeight: '38px', padding: '6px 12px' }}
          disabled={enviando}
          onClick={onFechar}
        >
          Fechar
        </button>
      </div>

      <div className="mt-4 flex justify-center rounded-xl bg-slate-100/80 p-3">
        <canvas
          ref={canvasRef}
          aria-label={`Prévia da imagem do resumo de ${dados.rotuloPeriodo}`}
          className="rounded-xl border border-slate-200 shadow-md"
          style={{ maxHeight: 'min(50dvh, 410px)', width: 'auto', maxWidth: '100%' }}
        />
      </div>

      {aviso && (
        <p role="status" className="mt-3 text-sm font-medium text-teal-800">
          {aviso}
        </p>
      )}
      {erro && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {erro}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2.5">
        <button
          ref={botaoPrincipalRef}
          type="button"
          className="whatsapp-button w-full"
          disabled={enviando}
          onClick={() => void enviarNoWhatsapp()}
        >
          <Icon name="share" className="w-5 h-5" />
          <span>{enviando ? 'Preparando imagem...' : 'Enviar no WhatsApp'}</span>
        </button>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            className="secondary-button w-full"
            disabled={enviando}
            onClick={() => void baixarPng()}
          >
            <Icon name="install" className="w-4 h-4" />
            <span>Baixar imagem (PNG)</span>
          </button>
          <a
            href={urlWhatsappTexto}
            target="_blank"
            rel="noopener noreferrer"
            className="secondary-button w-full text-center no-underline"
          >
            <span>Abrir resumo em texto</span>
          </a>
        </div>
      </div>
    </dialog>
  )
}
