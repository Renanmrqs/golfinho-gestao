import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import type { Fechamento } from '../../types/fechamentos'
import {
  baixarArquivoPng,
  compartilharImagemFechamento,
  desenharCartaoFechamento,
  gerarArquivoPngFechamento,
  gerarTextoWhatsappFechamento,
  montarUrlWhatsappTexto,
} from '../../utils/compartilharFechamento'

type ModalCompartilharFechamentoProps = {
  fechamento: Fechamento
  nomeAutor?: string
  titulo?: string
  subtitulo?: string
  onFechar: () => void
}

export default function ModalCompartilharFechamento({
  fechamento,
  nomeAutor,
  titulo = 'Enviar fechamento no WhatsApp',
  subtitulo = 'Confira a imagem pronta abaixo e toque para enviar no WhatsApp.',
  onFechar,
}: ModalCompartilharFechamentoProps) {
  const dialogoRef = useRef<HTMLDialogElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const botaoPrincipalRef = useRef<HTMLButtonElement>(null)
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [erro, setErro] = useState('')

  const textoResumo = gerarTextoWhatsappFechamento(fechamento, nomeAutor)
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
    desenharCartaoFechamento(canvas, fechamento, nomeAutor)
  }, [fechamento, nomeAutor])

  async function enviarNoWhatsapp() {
    const canvas = canvasRef.current
    if (!canvas || enviando) return
    setEnviando(true)
    setErro('')
    setAviso('')
    try {
      const arquivo = await gerarArquivoPngFechamento(canvas, fechamento.data)
      const resultado = await compartilharImagemFechamento(arquivo, textoResumo)
      if (resultado === 'compartilhado') {
        setAviso('Imagem pronta e compartilhada!')
      } else if (resultado === 'fallback_download') {
        setAviso(
          'Imagem PNG baixada neste aparelho. Para enviar pelo computador, anexe o arquivo no WhatsApp ou use o botão de resumo em texto abaixo.',
        )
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
      const arquivo = await gerarArquivoPngFechamento(canvas, fechamento.data)
      baixarArquivoPng(arquivo)
      setAviso('Imagem PNG salva no aparelho.')
    } catch (causa) {
      setErro(
        causa instanceof Error
          ? causa.message
          : 'Não foi possível baixar a imagem.',
      )
    }
  }

  return (
    <dialog
      ref={dialogoRef}
      className="confirmation-dialog share-dialog"
      aria-labelledby="compartilhar-titulo"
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
          <h2 id="compartilhar-titulo">{titulo}</h2>
          <p className="mt-1 text-sm text-muted">{subtitulo}</p>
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
          className="rounded-xl shadow-md border border-slate-200"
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
