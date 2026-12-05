/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core'
import { createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { runReminderCheck } from './lib/reminderRunner'

declare let self: ServiceWorkerGlobalScope & { __WB_MANIFEST: { url: string; revision: string | null }[] }

precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))
clientsClaim()

self.addEventListener('push', (event) => {
  let title = 'WellBean'
  let body = 'You have an update.'
  let url = './'
  try {
    const data = event.data?.json() as { title?: string; body?: string; url?: string } | undefined
    if (data?.title) title = data.title
    if (data?.body) body = data.body
    if (data?.url) url = data.url
  } catch {
    const text = event.data?.text()
    if (text) body = text
  }
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: new URL('icons/icon-192.png', self.location).href,
      badge: new URL('icons/icon-192.png', self.location).href,
      data: { url },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data as { url?: string } | undefined)?.url || './'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus()
      }
      return self.clients.openWindow(url)
    }),
  )
})

self.addEventListener('message', (event) => {
  const data = event.data as { type?: string } | undefined
  if (data?.type === 'SKIP_WAITING') void self.skipWaiting()
  if (data?.type === 'CHECK_REMINDERS') event.waitUntil(showDue())
})

self.addEventListener('periodicsync', ((event: ExtendableEvent & { tag?: string }) => {
  if (event.tag === 'wellbean-reminders') event.waitUntil(showDue())
}) as EventListener)

function showDue() {
  return runReminderCheck(async (title, body, tag) => {
    await self.registration.showNotification(title, {
      body,
      tag,
      icon: new URL('icons/icon-192.png', self.location).href,
      data: { url: './' },
    })
  })
}
