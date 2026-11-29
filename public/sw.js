// Service worker — şimdilik yalnızca Web Push (çevrimdışı önbellek yok).
// Elle yazılmış düz JS: derlenmez, /sw.js olarak olduğu gibi sunulur.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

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
