// Service worker — Web Push + çevrimdışı yedek sayfa.
// Elle yazılmış düz JS: derlenmez, /sw.js olarak olduğu gibi sunulur.
// Önbellek YALNIZCA offline.html: uygulama sayfaları/API hiç önbelleğe alınmaz (süre ve veri hep sunucudan).

const CACHE = 'sd-offline-v2'; // v2: günkurusu renkleri // offline.html değişirse sürümü artır
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.add(new Request(OFFLINE_URL, { cache: 'reload' })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

// Sayfa açılışı (navigate): önce ağ; ağ yoksa "Bağlantı yok" sayfası. Diğer isteklere (API, RSC, dosyalar) karışmaz.
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(
    (async () => {
      try {
        return await fetch(event.request);
      } catch {
        return (await caches.match(OFFLINE_URL)) ?? Response.error();
      }
    })(),
  );
});

self.addEventListener('push', (event) => {
  let data = { title: 'Sudoku Düello', body: '', url: '/news', tag: undefined };
  try {
    data = { ...data, ...event.data.json() };
  } catch {
    if (event.data) data.body = event.data.text();
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      tag: data.tag, // aynı bulmaca için yeni bildirim eskisinin yerine geçer
      data: { url: data.url },
      lang: 'tr',
    }),
  );
});

// Bildirime tıklanınca: açık sekme varsa ona odaklan ve yönlendir, yoksa yeni pencere
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const same = all.find((c) => new URL(c.url).origin === self.location.origin);
      if (same) {
        await same.focus();
        return same.navigate(url);
      }
      return self.clients.openWindow(url);
    })(),
  );
});
