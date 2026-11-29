'use client';

import { useEffect } from 'react';

/**
 * Liste görüntülenince okundu işaretle. Sayfa render'ında (GET) değil, istemciden POST ile —
 * önceden yükleme (prefetch) bildirimleri yanlışlıkla okundu saymasın.
 */
export function MarkRead({ upTo }: { upTo: string }) {
  useEffect(() => {
    fetch('/api/notifications/read', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ upTo }),
    }).catch(() => {});
  }, [upTo]);
  return null;
}
