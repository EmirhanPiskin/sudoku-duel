import type { StandingEntry } from '@/server/standings';

// Sunucu (sayfa, "Sıradakiler") ve istemci (kart ızgarası) ortak kullanır — 'use client' dosyasında olamaz.
export type Outcome = 'none' | 'open' | 'mine' | 'theirs' | 'won' | 'lost' | 'draw';

/** Kart durumu: çözülmedi / ben çözdüm / o çözdü / ikimiz de (kim kazandı). */
export function outcomeOf(me: StandingEntry | undefined, rivals: StandingEntry[]): Outcome {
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
