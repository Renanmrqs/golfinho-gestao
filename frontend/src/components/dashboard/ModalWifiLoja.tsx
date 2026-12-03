import { useCallback, useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import Icon from '../Icon'
import { obterWifiLoja, type WifiLoja } from '../../services/wifiApi'
import { baixarArquivoPng } from '../../utils/compartilharFechamento'
import {
  desenharPlaquinhaWifi,
  gerarArquivoPlaquinhaWifiPng,
  montarPayloadWifiQr,
} from '../../utils/wifiQr'

type ModalWifiLojaProps = {
  onFechar: () => void
}

export default function ModalWifiLoja({ onFechar }: ModalWifiLojaProps) {
  const dialogoRef = useRef<HTMLDialogElement>(null)
  const qrCanvasRef = useRef<HTMLCanvasElement>(null)
  const [wifi, setWifi] = useState<WifiLoja | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [baixando, setBaixando] = useState(false)

  const carregar = useCallback(async (signal?: AbortSignal) => {
    setCarregando(true)
    setErro('')
    try {
      const dados = await obterWifiLoja(signal)
      if (signal?.aborted) return
      setWifi(dados)
    } catch (causa) {
      if (signal?.aborted) return
      setErro(
        causa instanceof Error
          ? causa.message
          : 'Não foi possível carregar os dados do Wi-Fi agora.',
      )
    } finally {
      if (!signal?.aborted) setCarregando(false)
    }
  }, [])

  useEffect(() => {
    const dialogo = dialogoRef.current
    dialogo?.showModal()
    return () => dialogo?.close()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void carregar(controller.signal)
    return () => controller.abort()
  }, [carregar])

  useEffect(() => {
    const canvas = qrCanvasRef.current
    if (!canvas || !wifi || !wifi.configurado) return
    const payload = montarPayloadWifiQr(wifi.ssid, wifi.senha)
    void QRCode.toCanvas(canvas, payload, {
      width: 260,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0c253b', light: '#ffffff' },
    }).catch(() => {
      setErro('Não foi possível desenhar o QR Code do Wi-Fi.')
    })
  }, [wifi])

  async function copiarSenha() {
    if (!wifi || !wifi.configurado) return
    setErro('')
    setAviso('')
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Cópia automática indisponível neste navegador.')
      }
      await navigator.clipboard.writeText(wifi.senha)
      setAviso('Senha copiada!')
    } catch {
      setErro('Não foi possível copiar automaticamente. Mostre ou digite a senha abaixo.')
    }
  }

  async function baixarPlaquinha() {
    if (!wifi || !wifi.configurado || baixando) return
    setBaixando(true)
    setErro('')
    setAviso('')
    try {
      const qrAltaResolucao = document.createElement('canvas')
      await QRCode.toCanvas(qrAltaResolucao, montarPayloadWifiQr(wifi.ssid, wifi.senha), {
        width: 420,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#0c253b', light: '#ffffff' },
      })
      const plaquinhaCanvas = document.createElement('canvas')
      desenharPlaquinhaWifi(plaquinhaCanvas, qrAltaResolucao, wifi.ssid, wifi.senha)
      const arquivo = await gerarArquivoPlaquinhaWifiPng(plaquinhaCanvas)
      baixarArquivoPng(arquivo)
      setAviso('Plaquinha PNG salva no aparelho!')
    } catch (causa) {
      setErro(
        causa instanceof Error
          ? causa.message
          : 'Não foi possível gerar a plaquinha agora.',
      )
    } finally {
      setBaixando(false)
    }
  }

  return (
    <dialog
      ref={dialogoRef}
      className="confirmation-dialog share-dialog"
      aria-labelledby="wifi-modal-titulo"
      onCancel={(event) => {
        event.preventDefault()
        if (!baixando) onFechar()
      }}
      onClick={(event) => {
        if (event.target === dialogoRef.current && !baixando) onFechar()
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="wifi-modal-titulo">Wi-Fi da Peixaria</h2>
          <p className="mt-1 text-sm text-muted">
            Peça para o cliente apontar a câmera do celular para conectar automaticamente.
          </p>
        </div>
        <button
          type="button"
          className="secondary-button shrink-0"
          style={{ minHeight: '38px', padding: '6px 12px' }}
          disabled={baixando}
          onClick={onFechar}
        >
          Fechar
        </button>
      </div>

      {carregando && (
        <p className="mt-5 text-sm text-muted">Carregando dados do Wi-Fi...</p>
      )}

      {!carregando && erro && !wifi?.configurado && (
        <div className="mt-4">
          <p role="alert" className="text-sm text-red-700">{erro}</p>
          <button
            type="button"
            className="secondary-button mt-3"
            onClick={() => void carregar()}
          >
            Tentar novamente
          </button>
        </div>
      )}

      {!carregando && wifi && !wifi.configurado && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Wi-Fi ainda não configurado neste ambiente.</p>
          <p className="mt-1">
            Configure as variáveis <code>WIFI_SSID</code> e <code>WIFI_SENHA</code> na Vercel
            (ou no <code>backend/.env</code> local) para exibir o QR Code aqui.
          </p>
        </div>
      )}

      {!carregando && wifi && wifi.configurado && (
        <>
          <div className="mt-4 flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <canvas
              ref={qrCanvasRef}
              aria-label={`QR Code para conectar na rede Wi-Fi ${wifi.ssid}`}
              className="rounded-lg"
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">Rede</p>
              <p className="mt-0.5 text-lg font-extrabold text-slate-900 break-all">{wifi.ssid}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">Senha</p>
              <p className="mt-0.5 text-xl font-extrabold tracking-wide text-slate-900 break-all">
                {wifi.senha}
              </p>
            </div>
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

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              className="primary-button w-full"
              disabled={baixando}
              onClick={() => void copiarSenha()}
            >
              <Icon name="copy" className="w-4 h-4" />
              <span>Copiar senha</span>
            </button>
            <button
              type="button"
              className="secondary-button w-full"
              disabled={baixando}
              onClick={() => void baixarPlaquinha()}
            >
              <Icon name="install" className="w-4 h-4" />
              <span>{baixando ? 'Gerando...' : 'Baixar plaquinha (PNG)'}</span>
            </button>
          </div>
        </>
      )}
    </dialog>
  )
}
