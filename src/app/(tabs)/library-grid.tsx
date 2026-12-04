'use client';

import Link from 'next/link';
import { useState } from 'react';
import { formatDuration } from '@/core/rules';
import type { PuzzleStandings, StandingEntry } from '@/server/standings';
import { RevealButton } from '@/app/components/standings';
import styles from './home.module.css';
import { outcomeOf, type Outcome } from './outcome';

/** Durum hapı — renk tek başına anlam taşımasın diye hep yazılı. */
const PILL: Partial<Record<Outcome, string>> = {
  won: 'Kazandın',
  lost: 'Kaybettin',
  draw: 'Berabere',
  open: 'Devam',
  theirs: 'Sıran!',
  mine: 'Bekliyor',
};

function value(e: StandingEntry): string {
  if (e.state === 'solved') return e.finalTimeMs !== null ? formatDuration(e.finalTimeMs) : '';
  if (e.state === 'open') return 'çözüyor';
  return '—';
}

export function LibraryGrid({ initial }: { initial: PuzzleStandings[] }) {
  const [puzzles, setPuzzles] = useState(initial);
  const update = (s: PuzzleStandings) => setPuzzles((list) => list.map((p) => (p.puzzleId === s.puzzleId ? s : p)));

  return (
    <div className={styles.grid}>
      {puzzles.map((p) => {
        const me = p.entries.find((e) => e.isMe);
        const rivals = p.entries.filter((e) => !e.isMe);
        const outcome = outcomeOf(me, rivals);
        const hidden = rivals.some((r) => r.hidden);
        // Düelloda kazananın süresinin altında kendi renginde çizgi (skor satırıyla aynı dil)
        const winner = outcome === 'won' ? 'me' : outcome === 'lost' ? 'rival' : null;
        return (
          <div key={p.puzzleId} className={`${styles.card} ${styles[outcome]}`}>
            <Link href={`/play/${p.difficulty}/${p.number}`} prefetch={false} className={styles.cover}>
              <span className={styles.cardHead}>
                <span className={styles.number}>{p.number}</span>
                {PILL[outcome] && <span className={styles.pill}>{PILL[outcome]}</span>}
              </span>
              {outcome === 'none' ? null : (
                <>
                  <span className={styles.who}>
                    <span className={styles.whoName}>Sen</span>
                    <span className={`${styles.whoValue} ${winner === 'me' ? styles.winMe : ''}`}>
                      {me ? (me.state === 'open' ? 'devam' : value(me)) : '—'}
                    </span>
                  </span>
                  {rivals.map((r) => (
                    <span key={r.userId} className={styles.who}>
                      <span className={styles.whoName}>{r.displayName}</span>
                      <span className={`${styles.whoValue} ${winner === 'rival' ? styles.winRival : ''}`}>{value(r)}</span>
                    </span>
                  ))}
                </>
              )}
            </Link>
            {hidden && (
              <span className={styles.eyeSlot}>
                <RevealButton puzzleId={p.puzzleId} onRevealed={update} label="Rakibin süresini göster" />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
