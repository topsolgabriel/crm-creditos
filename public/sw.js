// Service Worker — recebe push notifications (FCM ou qualquer servidor Web Push)
// Para push enviado pelo servidor, adicione firebase-messaging-sw.js com o SDK compat.
// Este arquivo cobre o recebimento de pushes quando o app está fechado.

self.addEventListener('push', (event) => {
  const payload = event.data?.json?.() ?? {}
  const title = payload.notification?.title ?? 'CRM Créditos'
  const body  = payload.notification?.body  ?? 'Você tem ações pendentes.'

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: 'crm-push',
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
      for (const win of wins) {
        if (win.url.startsWith(self.location.origin)) return win.focus()
      }
      return clients.openWindow('/')
    })
  )
})
