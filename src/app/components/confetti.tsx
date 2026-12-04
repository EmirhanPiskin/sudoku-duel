'use client';

import { useMemo } from 'react';
import styles from './confetti.module.css';

const COLORS = ['var(--me)', 'var(--rival)', 'var(--hint)', '#f2c94c'];

/** Çözünce tek seferlik konfeti (yalnızca CSS). Ekranı kapatmaz, tıklamaları engellemez. */
export function Confetti({ pieces = 56 }: { pieces?: number }) {
  // Yalnızca istemcide, çözüm anında oluşur — hidrasyon farkı yok
  const items = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        x: Math.random() * 100, // yatay başlangıç (vw)
        drift: (Math.random() - 0.5) * 30, // yatay kayma (vw)
        delay: Math.random() * 250,
        duration: 1400 + Math.random() * 1100,
        spin: (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 540),
        w: 6 + Math.random() * 6,
        round: i % 4 === 0,
        color: COLORS[i % COLORS.length],
      })),
    [pieces],
  );
  return (
    <div className={styles.layer} aria-hidden>
      {items.map((p, i) => (
        <span
          key={i}
          className={styles.piece}
          style={
            {
              left: `${p.x}vw`,
              width: p.w,
              height: p.round ? p.w : p.w * 1.6,
              borderRadius: p.round ? '50%' : 2,
              background: p.color,
              animationDelay: `${p.delay}ms`,
              animationDuration: `${p.duration}ms`,
              '--drift': `${p.drift}vw`,
              '--spin': `${p.spin}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
