'use client';

import { useEffect } from 'react';
import { UNREAD_EVENT } from '@/app/components/tab-bar';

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
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { unread: number } | null) => d && window.dispatchEvent(new CustomEvent(UNREAD_EVENT, { detail: d.unread })))
      .catch(() => {});
  }, [upTo]);
  return null;
}
