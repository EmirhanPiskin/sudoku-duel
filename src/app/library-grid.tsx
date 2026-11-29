'use client';

import Link from 'next/link';
import { useState } from 'react';
import { formatDuration } from '@/core/rules';
import type { PuzzleStandings, StandingEntry } from '@/server/standings';
import { RevealButton } from './components/standings';
import styles from './home.module.css';

type Outcome = 'none' | 'open' | 'mine' | 'theirs' | 'won' | 'lost' | 'draw';

/** Kart durumu: çözülmedi / ben çözdüm / o çözdü / ikimiz de (kim kazandı). */
function outcomeOf(me: StandingEntry | undefined, rivals: StandingEntry[]): Outcome {
  const iSolved = me?.state === 'solved';
  const solvedRivals = rivals.filter((r) => r.state === 'solved');
  if (iSolved && solvedRivals.length) {
    const best = Math.min(...solvedRivals.map((r) => r.rank ?? Infinity));
    const mine = me.rank ?? Infinity;
    return mine < best ? 'won' : mine > best ? 'lost' : 'draw';
  }
  if (iSolved) return 'mine';
  if (solvedRivals.length) return 'theirs';
  return me?.state === 'open' ? 'open' : 'none';
}

const BADGE: Partial<Record<Outcome, string>> = {
  won: '🏆 Kazandın',
  lost: 'Kaybettin',
  draw: 'Berabere',
  open: 'Devam ediyor',
};

function line(e: StandingEntry): string {
  if (e.state === 'solved') return e.finalTimeMs !== null ? formatDuration(e.finalTimeMs) : 'çözdü';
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
        return (
          <div key={p.puzzleId} className={`${styles.card} ${styles[outcome]}`}>
            <Link href={`/play/${p.difficulty}/${p.number}`} prefetch={false} className={styles.cover}>
              <span className={styles.cardHead}>
                <span className={styles.number}>#{p.number}</span>
                {BADGE[outcome] && <span className={styles.badge}>{BADGE[outcome]}</span>}
              </span>
              <span className={styles.who}>
                <span className={styles.whoName}>Sen</span>
                <span className={styles.whoValue}>{me ? (me.state === 'open' ? 'devam' : line(me)) : '—'}</span>
              </span>
              {rivals.map((r) => (
                <span key={r.userId} className={styles.who}>
                  <span className={styles.whoName}>{r.displayName}</span>
                  <span className={styles.whoValue}>{line(r)}</span>
                </span>
              ))}
            </Link>
            {rivals.some((r) => r.hidden) && (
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
