self.addEventListener('push', (event) => {
  if (!event.data) return

  let payload
  try {
    payload = event.data.json()
  } catch {
    payload = { title: 'Aurum Terminal', body: event.data.text() }
  }

  const { title = 'Aurum Terminal', body = '', tag, data = {} } = payload

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag: tag || 'aurum-notif',
      icon: '/icons/icon-192.png',
      badge: '/icons/badge-96.png',
      vibrate: [200, 100, 200],
      requireInteraction: true,   // stays until user dismisses — like eBay
      renotify: true,
      data,
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  const url = event.notification.data?.url || '/mobile'

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Focus existing tab if open
      for (const client of clientList) {
        if (client.url.includes(url) && 'focus' in client) {
          return client.focus()
        }
      }
      // Otherwise open new tab
      if (clients.openWindow) {
        return clients.openWindow(url)
      }
    })
  )
})
