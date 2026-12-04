'use client';

import { useEffect, useState } from 'react';
import styles from './news.module.css';

type State = 'loading' | 'unsupported' | 'ios-install' | 'server-off' | 'denied' | 'off' | 'on' | 'error';

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

const post = (url: string, body: object) =>
  fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

/** Telefon/tarayıcı bildirimleri: izin iste, service worker'a abone ol, aboneliği sunucuya kaydet. */
export function PushToggle() {
  const [state, setState] = useState<State>('loading');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [key, setKey] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const standalone = window.matchMedia('(display-mode: standalone)').matches;
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        // iPhone'da push yalnızca ana ekrana eklenmiş uygulamada var
        setState(isIos && !standalone ? 'ios-install' : 'unsupported');
        return;
      }
      const res = await fetch('/api/push/key');
      const { publicKey } = (await res.json()) as { publicKey: string | null };
      if (!publicKey) return setState('server-off');
      setKey(publicKey);
      if (Notification.permission === 'denied') return setState('denied');
      const reg = await navigator.serviceWorker.register('/sw.js');
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        // Sunucuyla eşitle (ör. aynı tarayıcıda başka hesapla girildiyse abonelik bu hesaba geçer)
        await post('/api/push/subscribe', { subscription: sub.toJSON() });
        setState('on');
      } else setState('off');
    })().catch(() => setState('error'));
  }, []);

  async function enable() {
    if (!key) return;
    setBusy(true);
    setNote(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setState(permission === 'denied' ? 'denied' : 'off');
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      // Anahtar değişmiş olabilir: eski aboneliği bırakıp yenisini al
      await (await reg.pushManager.getSubscription())?.unsubscribe();
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) });
      const res = await post('/api/push/subscribe', { subscription: sub.toJSON() });
      if (!res.ok) throw new Error();
      setState('on');
    } catch {
      setState('error');
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setNote(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await post('/api/push/unsubscribe', { endpoint: sub.endpoint });
        await sub.unsubscribe();
      }
      setState('off');
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    try {
      const res = await post('/api/push/test', {});
      const data = await res.json();
      setNote(res.ok ? (data.sent ? 'Test bildirimi gönderildi.' : 'Gönderilecek abonelik bulunamadı.') : data.message);
    } finally {
      setBusy(false);
    }
  }

  const TEXT: Record<State, string> = {
    loading: 'Kontrol ediliyor…',
    unsupported: 'Bu tarayıcı bildirimleri desteklemiyor.',
    'ios-install': "iPhone'da bildirim için önce Safari'de Paylaş → Ana Ekrana Ekle, sonra uygulamayı oradan aç.",
    'server-off': 'Sunucuda push anahtarları yok (npm run push:keys).',
    denied: 'Bildirim izni reddedilmiş — tarayıcı/site ayarlarından açman gerekiyor.',
    off: 'Rakibin bir bulmacayı çözünce telefonuna/tarayıcına bildirim gelsin mi?',
    on: 'Bildirimler açık.',
    error: 'Bir şeyler ters gitti — sayfayı yenileyip tekrar dene.',
  };

  return (
    <div className={`card ${styles.push}`}>
      <div className={styles.pushText}>
        <strong>🔔 Bildirimler</strong>
        <span className="muted">{TEXT[state]}</span>
        {note && <span className={styles.note}>{note}</span>}
      </div>
      <div className={styles.pushActions}>
        {state === 'off' && (
          <button type="button" onClick={enable} disabled={busy}>
            Aç
          </button>
        )}
        {state === 'on' && (
          <>
            <button type="button" className="ghost" onClick={test} disabled={busy}>
              Test
            </button>
            <button type="button" className="ghost" onClick={disable} disabled={busy}>
              Kapat
            </button>
          </>
        )}
      </div>
    </div>
  );
}
