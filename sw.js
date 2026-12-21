// Limo Chat 2.24.5 — network-only asset delivery.
// Browser storage is reserved for authentication/session state and app-owned user data.
// Source files, stylesheets, images, fonts and CDN dependencies are never written to Cache Storage.
const RELEASE_BUILD_ID = '22405-network-only-r1';

self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Remove caches created by previous Limo releases without touching other apps
    // hosted on the same origin or the user's local/session storage.
    const keys = await caches.keys();
    const oldLimoCaches = keys.filter(key =>
      key.startsWith('limo-chat-v') ||
      key.startsWith('limo-static-v') ||
      key.startsWith('limo-modules-v')
    );
    await Promise.all(oldLimoCaches.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  // Bypass Cache Storage and the browser HTTP cache to prevent stale assets after deploys.
  event.respondWith(fetch(event.request, { cache: 'no-store' }));
});

self.addEventListener('sync', event => {
  if (event.tag !== 'limo-outbox') return;
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clients) client.postMessage({ type: 'LIMO_OUTBOX_SYNC' });
  })());
});

self.addEventListener('push', event => event.waitUntil((async () => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (_) {
    data = { body: event.data?.text?.() || 'پیام جدید دریافت شد' };
  }
  await self.registration.showNotification(String(data.title || 'Limo Chat').slice(0, 80), {
    body: String(data.body || 'پیام جدید دریافت شد').slice(0, 180),
    icon: data.icon || './icon-192.png',
    badge: './icon-192.png',
    tag: String(data.tag || 'limo-push'),
    renotify: false,
    data: { url: data.url || './' }
  });
})()));

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    let target;
    try {
      target = new URL(event.notification.data?.url || './', self.location.origin);
    } catch (_) {
      target = new URL('./', self.location.origin);
    }
    if (target.origin !== self.location.origin) target = new URL('./', self.location.origin);
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clients) {
      if (new URL(client.url).origin !== self.location.origin) continue;
      try { await client.navigate(target.href); } catch (_) {}
      return client.focus();
    }
    return self.clients.openWindow(target.href);
  })());
});
