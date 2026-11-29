import Link from 'next/link';
import { requireUser } from '@/server/auth';
import { getNotifications } from '@/server/notifications';
import { MarkRead } from './mark-read';
import styles from './news.module.css';
import { PushToggle } from './push-toggle';

export const metadata = { title: 'Yenilikler · Sudoku Düello' };

function ago(iso: string, now: number): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'az önce';
  if (s < 3600) return `${Math.floor(s / 60)} dk önce`;
  if (s < 86_400) return `${Math.floor(s / 3600)} sa önce`;
  if (s < 7 * 86_400) return `${Math.floor(s / 86_400)} gün önce`;
  return new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
}

export default async function NewsPage() {
  const user = await requireUser();
  const items = await getNotifications(user.id);
  const now = Date.now();
  const hasUnread = items.some((i) => !i.read);

  return (
    <main className="stack">
      <Link href="/" className="muted" style={{ textDecoration: 'none' }}>
        ← Kütüphane
      </Link>
      <h1>Yenilikler</h1>

      <PushToggle />

      {items.length === 0 ? (
        <p className="muted">Henüz bir şey yok. Rakibin bir bulmaca çözünce burada göreceksin.</p>
      ) : (
        <ol className={`card ${styles.list}`}>
          {items.map((n) => (
            <li key={n.id} className={n.read ? undefined : styles.unread}>
              <Link href={n.url} className={styles.item}>
                <span className={styles.text}>{n.text}</span>
                <span className={styles.when}>{ago(n.createdAt, now)}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      {hasUnread && <MarkRead upTo={items[0].id} />}
    </main>
  );
}
