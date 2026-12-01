const CACHE_NAME = 'hero-gym-v46';
const CORE_ASSETS = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];
const scheduledTimers = new Map();

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith(
    fetch(req, { cache: 'no-store' })
      .then((res) => {
        if (res && res.ok && req.url.startsWith(self.location.origin)) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SHOW_NOTIFICATION' && data.payload) {
    const p = data.payload;
    self.registration.showNotification(p.title, {
      body: p.body,
      tag: p.tag || 'hero-gym-timer',
      icon: p.icon || './icons/icon-192.png',
      badge: p.badge || './icons/icon-192.png',
      vibrate: [200, 100, 200],
      renotify: true
    }).catch(() => {});
  } else if (data.type === 'SCHEDULE_NOTIFICATION' && data.payload) {
    const p = data.payload;
    const tag = p.tag || 'hero-gym-timer';
    if (scheduledTimers.has(tag)) {
      clearTimeout(scheduledTimers.get(tag));
      scheduledTimers.delete(tag);
    }
    const delay = Math.max(500, Number(data.delayMs) || 1000);
    const tid = setTimeout(() => {
      scheduledTimers.delete(tag);
      self.registration.showNotification(p.title, {
        body: p.body,
        tag,
        icon: p.icon || './icons/icon-192.png',
        badge: p.badge || './icons/icon-192.png',
        vibrate: [220, 100, 220],
        renotify: true
      }).catch(() => {});
    }, delay);
    scheduledTimers.set(tag, tid);
  } else if (data.type === 'CANCEL_NOTIFICATION') {
    const tag = data.tag || 'hero-gym-timer';
    if (scheduledTimers.has(tag)) {
      clearTimeout(scheduledTimers.get(tag));
      scheduledTimers.delete(tag);
    }
  } else if (data.type === 'SHOW_ACTIVE_SESSION_NOTIFICATION' && data.payload) {
    const p = data.payload;
    self.registration.showNotification(p.title, {
      body: p.body,
      tag: p.tag || 'hero-gym-active-session',
      icon: p.icon || './icons/icon-192.png',
      badge: p.badge || './icons/icon-192.png',
      silent: true,
      requireInteraction: true,
      renotify: false
    }).catch(() => {});
  } else if (data.type === 'CLOSE_ACTIVE_SESSION_NOTIFICATION') {
    const tag = data.tag || 'hero-gym-active-session';
    self.registration.getNotifications({ tag }).then((list) => {
      list.forEach((n) => n.close());
    }).catch(() => {});
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('./');
    })
  );
});
