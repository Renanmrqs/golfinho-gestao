// Service Worker do Golfinho Gestão: instalação PWA e notificações Web Push sem cachear /api.
self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return
  const url = new URL(event.request.url)
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/health')) return
  event.respondWith(fetch(event.request))
})

self.addEventListener('push', (event) => {
  let dados = {
    titulo: 'Golfinho Gestão',
    corpo: 'Novo fechamento registrado.',
    url: '/fechamentos',
    tag: 'golfinho-fechamento',
  }
  if (event.data) {
    try {
      const lido = event.data.json()
      if (lido && typeof lido === 'object') {
        dados = {
          titulo: typeof lido.titulo === 'string' ? lido.titulo : dados.titulo,
          corpo: typeof lido.corpo === 'string' ? lido.corpo : dados.corpo,
          url: typeof lido.url === 'string' ? lido.url : dados.url,
          tag: typeof lido.tag === 'string' ? lido.tag : dados.tag,
        }
      }
    } catch {
      dados.corpo = event.data.text() || dados.corpo
    }
  }

  event.waitUntil(
    self.registration.showNotification(dados.titulo, {
      body: dados.corpo,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: dados.tag,
      renotify: true,
      data: { url: dados.url },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const destino = event.notification.data?.url || '/fechamentos'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((abas) => {
      for (const aba of abas) {
        if ('focus' in aba) {
          void aba.navigate?.(destino)
          return aba.focus()
        }
      }
      return self.clients.openWindow(destino)
    }),
  )
})
