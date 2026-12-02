import { useState } from 'react'
import Icon from './Icon'

type BannerInstalacaoPwaProps = {
  podeInstalar: boolean
  ehIos: boolean
  dicaIosAberta: boolean
  onInstalar: () => Promise<void>
}

const CHAVE_DISPENSADO = 'golfinho.pwa.dispensado'

function foiDispensadoNaSessao(): boolean {
  try {
    return window.sessionStorage.getItem(CHAVE_DISPENSADO) === '1'
  } catch {
    return false
  }
}

export default function BannerInstalacaoPwa({
  podeInstalar,
  ehIos,
  dicaIosAberta,
  onInstalar,
}: BannerInstalacaoPwaProps) {
  const [dispensado, setDispensado] = useState(foiDispensadoNaSessao)
  const [instalando, setInstalando] = useState(false)

  if (!podeInstalar || dispensado) return null

  function dispensar() {
    setDispensado(true)
    try {
      window.sessionStorage.setItem(CHAVE_DISPENSADO, '1')
    } catch {
      // Ignora indisponibilidade de sessionStorage em modos restritos.
    }
  }

  async function acionarInstalacao() {
    if (instalando) return
    setInstalando(true)
    try {
      await onInstalar()
    } finally {
      setInstalando(false)
    }
  }

  return (
    <section
      className="no-print mb-5 rounded-xl border border-teal-200/90 bg-gradient-to-r from-teal-50/90 to-sky-50/80 px-4 py-3.5 shadow-xs lg:hidden"
      aria-label="Instalar aplicativo no celular"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-ocean shadow-xs">
            <Icon name="install" className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-extrabold text-navy">
              Instalar o Golfinho no celular
            </p>
            <p className="mt-0.5 text-xs text-muted">
              Abre direto na tela inicial, igual a um aplicativo.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="primary-button mt-0"
            style={{ minHeight: '40px', padding: '8px 14px', fontSize: '13.5px' }}
            disabled={instalando}
            onClick={() => void acionarInstalacao()}
          >
            {ehIos
              ? dicaIosAberta
                ? 'Ocultar passos'
                : 'Como instalar'
              : instalando
                ? 'Abrindo…'
                : 'Instalar app'}
          </button>
          <button
            type="button"
            className="rounded-lg px-2.5 py-2 text-xs font-semibold text-muted hover:text-navy"
            onClick={dispensar}
          >
            Agora não
          </button>
        </div>
      </div>

      {dicaIosAberta && (
        <p className="mt-3 rounded-lg border border-teal-200/80 bg-white/90 px-3 py-2.5 text-xs leading-relaxed text-slate-700">
          No iPhone/iPad: toque no botão <strong>Compartilhar</strong> na barra do Safari e depois em{' '}
          <strong>Adicionar à Tela de Início</strong>.
        </p>
      )}
    </section>
  )
}
