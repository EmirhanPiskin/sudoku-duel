'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import styles from './tab-bar.module.css';

/** Okunmamış sayısı değişince (Yenilikler okundu) alt menüye haber vermek için olay adı. */
export const UNREAD_EVENT = 'sd:unread';

const TABS = [
  { href: '/', label: 'Kütüphane', icon: GridIcon, match: (p: string) => p === '/' },
  { href: '/stats', label: 'Kafa kafaya', icon: TrophyIcon, match: (p: string) => p.startsWith('/stats') },
  { href: '/news', label: 'Yenilikler', icon: BellIcon, match: (p: string) => p.startsWith('/news') },
];

/**
 * Alt menü — ana ekrana eklenmiş uygulamada (iPhone) tarayıcının geri/ileri tuşları yok; gezinme buradan.
 * Ev çizgisiyle (home indicator) çakışmasın diye alt boşluk safe-area kadar büyür.
 */
export function TabBar({ unread: initialUnread }: { unread: number }) {
  const pathname = usePathname();
  const [unread, setUnread] = useState(initialUnread);

  // Layout gezinmede yeniden çizilmez; sunucudan gelen yeni sayı ve "okundu" olayı ile güncel kalsın
  useEffect(() => setUnread(initialUnread), [initialUnread]);
  useEffect(() => {
    const h = (e: Event) => setUnread((e as CustomEvent<number>).detail);
    window.addEventListener(UNREAD_EVENT, h);
    return () => window.removeEventListener(UNREAD_EVENT, h);
  }, []);

  return (
    <nav className={styles.bar} aria-label="Ana menü">
      {TABS.map(({ href, label, icon: Icon, match }) => {
        const active = match(pathname);
        const badge = href === '/news' && unread > 0;
        return (
          <Link
            key={href}
            href={href}
            prefetch={href === '/news' ? false : undefined}
            className={`${styles.tab} ${active ? styles.active : ''}`}
            aria-current={active ? 'page' : undefined}
            aria-label={badge ? `${label}, ${unread} okunmamış` : label}
          >
            <span className={styles.iconWrap}>
              <Icon />
              {badge && <span className={styles.count}>{unread > 9 ? '9+' : unread}</span>}
            </span>
            <span className={styles.label}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function GridIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" />
    </svg>
  );
}

function TrophyIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M7 6H4.5a2.5 2.5 0 0 0 2.6 3.9M17 6h2.5a2.5 2.5 0 0 1-2.6 3.9" />
      <path d="M12 14v3.5M8.5 20.5h7M9.5 20.5c0-1.7 1.1-3 2.5-3s2.5 1.3 2.5 3" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      <path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15l1.5-2Z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </svg>
  );
}
