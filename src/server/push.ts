/**
 * Web Push (VAPID). Anahtarlar .env.local'de: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT
 * (`npm run push:keys` üretir). Anahtar yoksa push sessizce atlanır — uygulama içi liste yine çalışır.
 *
 * Telefonda çalışması için uygulama HTTPS'te yayında olmalı (localhost istisna); iPhone'da ayrıca
 * ana ekrana eklenmiş (PWA) olmalı.
 */
import { sendNotification, setVapidDetails, WebPushError } from 'web-push';
import { ApiError } from './attempts';
import { query } from './db';
import { getNotifications } from './notifications';

let configured: boolean | null = null;

function ensureConfigured(): boolean {
  if (configured !== null) return configured;
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  configured = Boolean(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);
  if (configured) setVapidDetails(VAPID_SUBJECT || 'mailto:sudoku-duel@example.invalid', VAPID_PUBLIC_KEY!, VAPID_PRIVATE_KEY!);
  else console.warn('VAPID anahtarları yok — Web Push kapalı (npm run push:keys)');
  return configured;
}

export const vapidPublicKey = () => (ensureConfigured() ? process.env.VAPID_PUBLIC_KEY! : null);

interface SubscriptionInput {
  endpoint?: unknown;
  keys?: { p256dh?: unknown; auth?: unknown };
}

export async function saveSubscription(userId: string, sub: SubscriptionInput, userAgent: string | null) {
  const { endpoint, keys } = sub ?? {};
  if (typeof endpoint !== 'string' || !endpoint.startsWith('https://') || typeof keys?.p256dh !== 'string' || typeof keys?.auth !== 'string') {
    throw new ApiError(400, 'bad_subscription', 'Geçersiz abonelik');
  }
  // Aynı tarayıcı başka hesapla girerse abonelik yeni kullanıcıya geçer
  await query(
    `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (endpoint) DO UPDATE
       SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth, user_agent = EXCLUDED.user_agent`,
    [userId, endpoint, keys.p256dh, keys.auth, userAgent?.slice(0, 300) ?? null],
  );
  return { ok: true };
}

export async function deleteSubscription(userId: string, endpoint: unknown) {
  if (typeof endpoint === 'string') {
    await query('DELETE FROM push_subscriptions WHERE user_id = $1 AND endpoint = $2', [userId, endpoint]);
  }
  return { ok: true };
}

interface Payload {
  title: string;
  body: string;
  url: string;
  tag: string;
}

async function sendToUser(userId: string, payload: Payload): Promise<number> {
  const subs = await query<{ id: string; endpoint: string; p256dh: string; auth: string }>(
    'SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1',
    [userId],
  );
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), {
          TTL: 60 * 60 * 24, // bir gün içinde teslim edilemezse düşsün
          urgency: 'normal',
        });
        sent++;
        await query('UPDATE push_subscriptions SET last_success_at = now() WHERE id = $1', [s.id]);
      } catch (err) {
        // 404/410: abonelik artık geçersiz (izin kaldırıldı, tarayıcı silindi) → temizle
        if (err instanceof WebPushError && (err.statusCode === 404 || err.statusCode === 410)) {
          await query('DELETE FROM push_subscriptions WHERE id = $1', [s.id]);
        } else {
          console.error('push gönderilemedi', (err as Error).message);
        }
      }
    }),
  );
  return sent;
}

/** Bir ilk-deneme çözümünün açtığı bildirimleri push olarak gönder (Bitir yanıtından sonra çalışır). */
export async function pushRivalSolved(attemptId: string): Promise<void> {
  if (!ensureConfigured()) return;
  const recipients = await query<{ user_id: string }>('SELECT user_id FROM notifications WHERE attempt_id = $1', [attemptId]);
  for (const { user_id } of recipients) {
    const [item] = await getNotifications(user_id, { attemptId, limit: 1 });
    if (!item) continue;
    await sendToUser(user_id, { title: 'Sudoku Düello', body: item.text, url: item.url, tag: `puzzle-${item.puzzleId}` });
  }
}

/** Ayarlar ekranındaki "test bildirimi" düğmesi. */
export async function pushTest(userId: string): Promise<{ sent: number }> {
  if (!ensureConfigured()) throw new ApiError(503, 'push_disabled', 'Sunucuda push anahtarları yok (npm run push:keys)');
  const sent = await sendToUser(userId, { title: 'Sudoku Düello', body: 'Bildirimler çalışıyor 🎉', url: '/news', tag: 'test' });
  return { sent };
}
