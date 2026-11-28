import { useCallback, useEffect, useState } from 'react'
import {
  buscarChavePublicaPush,
  desativarInscricaoPush,
  dispararTestePush,
  salvarInscricaoPush,
  urlBase64ParaUint8Array,
} from '../services/notificacoesApi'

type EstadoPush = 'indisponivel' | 'requer-instalacao-ios' | 'desativado' | 'ativo' | 'bloqueado'

function ehIosSemStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const ios = /iphone|ipad|ipod/i.test(window.navigator.userAgent)
  const standalone =
    (window.matchMedia?.('(display-mode: standalone)').matches ?? false) ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
  return ios && !standalone
}

function extrairDadosSubscription(sub: PushSubscription) {
  const json = sub.toJSON()
  const p256dh = json.keys?.p256dh
  const auth = json.keys?.auth
  if (!sub.endpoint || !p256dh || !auth) {
    throw new Error('Navegador não forneceu as chaves de notificação.')
  }
  return { endpoint: sub.endpoint, keys: { p256dh, auth } }
}

export function useNotificacoesPush(perfilId: string) {
  const [estado, setEstado] = useState<EstadoPush>('desativado')
  const [carregando, setCarregando] = useState(false)
  const [endpointAtual, setEndpointAtual] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')

  const sincronizarEstado = useCallback(async () => {
    if (typeof window === 'undefined') return
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      setEstado(ehIosSemStandalone() ? 'requer-instalacao-ios' : 'indisponivel')
      return
    }
    if (Notification.permission === 'denied') {
      setEstado('bloqueado')
      return
    }
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        const dados = extrairDadosSubscription(sub)
        setEndpointAtual(dados.endpoint)
        setEstado('ativo')
        await salvarInscricaoPush(dados).catch(() => {})
      } else {
        setEndpointAtual(null)
        setEstado('desativado')
      }
    } catch {
      setEstado('desativado')
    }
  }, [])

  useEffect(() => {
    void sincronizarEstado()
  }, [sincronizarEstado, perfilId])

  async function ativar() {
    if (carregando) return
    setAviso('')
    setCarregando(true)
    try {
      const permissao = await Notification.requestPermission()
      if (permissao !== 'granted') {
        setEstado(permissao === 'denied' ? 'bloqueado' : 'desativado')
        setAviso('Permita as notificações no navegador para receber alertas.')
        return
      }
      const reg = await navigator.serviceWorker.register('/sw.js')
      await navigator.serviceWorker.ready
      const chavePublica = await buscarChavePublicaPush()
      let sub = await reg.pushManager.getSubscription()
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ParaUint8Array(chavePublica),
        })
      }
      const dados = extrairDadosSubscription(sub)
      await salvarInscricaoPush(dados)
      setEndpointAtual(dados.endpoint)
      setEstado('ativo')
      setAviso('Alertas ativados neste celular!')
    } catch (causa) {
      setAviso(causa instanceof Error ? causa.message : 'Não foi possível ativar os alertas.')
    } finally {
      setCarregando(false)
    }
  }

  async function desativar() {
    if (carregando) return
    setAviso('')
    setCarregando(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        await desativarInscricaoPush(sub.endpoint).catch(() => {})
        await sub.unsubscribe()
      }
      setEndpointAtual(null)
      setEstado('desativado')
      setAviso('Alertas desativados neste aparelho.')
    } catch {
      setAviso('Não foi possível desativar os alertas.')
    } finally {
      setCarregando(false)
    }
  }

  async function testar() {
    if (carregando) return
    setAviso('')
    setCarregando(true)
    try {
      const enviados = await dispararTestePush(endpointAtual ?? undefined)
      setAviso(
        enviados > 0
          ? 'Notificação de teste enviada! Confira no topo do celular.'
          : 'Não foi possível entregar o teste neste aparelho; reative os alertas.',
      )
    } catch (causa) {
      setAviso(causa instanceof Error ? causa.message : 'Falha ao enviar teste.')
    } finally {
      setCarregando(false)
    }
  }

  return { estado, carregando, aviso, ativar, desativar, testar }
}
