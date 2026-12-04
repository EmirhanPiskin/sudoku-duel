'use client';

import { useEffect } from 'react';

/**
 * Service worker'ı her sayfada kaydet (önceden yalnızca Yenilikler'de bildirim açılınca kaydediliyordu) —
 * çevrimdışı yedek sayfa ilk ziyaretten itibaren hazır olsun. Aynı /sw.js; push aboneliği etkilenmez.
 * Geliştirmede kaydedilmez (dev sunucusunu yeniden başlatınca eski sayfayı tutmasın diye).
 */
export function SwRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  return null;
}
