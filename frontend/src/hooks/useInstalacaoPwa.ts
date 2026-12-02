import { useEffect, useState } from 'react'

interface EventoInstalacaoPwa extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function estaEmModoApp(): boolean {
  if (typeof window === 'undefined') return false
  const standaloneMidia = window.matchMedia?.('(display-mode: standalone)').matches ?? false
  const standaloneIos = Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
  return standaloneMidia || standaloneIos
}

function ehDispositivoIos(): boolean {
  if (typeof window === 'undefined') return false
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent)
}

export function useInstalacaoPwa() {
  const [pedidoInstalacao, setPedidoInstalacao] = useState<EventoInstalacaoPwa | null>(null)
  const [instalado, setInstalado] = useState(estaEmModoApp)
  const [dicaIosAberta, setDicaIosAberta] = useState(false)
  const podeDicaIos = !instalado && !pedidoInstalacao && ehDispositivoIos()

  useEffect(() => {
    if (instalado) return

    const capturarPrompt = (evento: Event) => {
      evento.preventDefault()
      setPedidoInstalacao(evento as EventoInstalacaoPwa)
    }

    const marcarInstalado = () => {
      setInstalado(true)
      setPedidoInstalacao(null)
      setDicaIosAberta(false)
    }

    window.addEventListener('beforeinstallprompt', capturarPrompt)
    window.addEventListener('appinstalled', marcarInstalado)
    return () => {
      window.removeEventListener('beforeinstallprompt', capturarPrompt)
      window.removeEventListener('appinstalled', marcarInstalado)
    }
  }, [instalado])

  async function instalar() {
    if (pedidoInstalacao) {
      await pedidoInstalacao.prompt()
      const escolha = await pedidoInstalacao.userChoice
      if (escolha.outcome === 'accepted') {
        setPedidoInstalacao(null)
      }
      return
    }
    if (podeDicaIos) {
      setDicaIosAberta((aberta) => !aberta)
    }
  }

  return {
    podeInstalar: !instalado && (pedidoInstalacao !== null || podeDicaIos),
    ehIos: podeDicaIos,
    dicaIosAberta,
    instalar,
  }
}
