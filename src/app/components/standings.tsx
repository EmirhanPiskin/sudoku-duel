'use client';

import { useState } from 'react';
import { formatDuration } from '@/core/rules';
import type { PuzzleStandings, StandingEntry } from '@/server/standings';
import styles from './standings.module.css';

export async function revealPuzzle(puzzleId: number): Promise<PuzzleStandings> {
  const res = await fetch(`/api/puzzles/${puzzleId}/reveal`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message ?? 'Açılamadı');
  return res.json();
}

/** Göz ikonu: rakibin gizli süresini açar. Kalıcıdır — açılınca sunucu süreyi göndermeye başlar. */
export function RevealButton({
  puzzleId,
  onRevealed,
  label = 'Süreyi göster',
}: {
  puzzleId: number;
  onRevealed: (s: PuzzleStandings) => void;
  label?: string;
}) {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      className={styles.eye}
      disabled={pending}
      title={label}
      aria-label={label}
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        setPending(true);
        try {
          onRevealed(await revealPuzzle(puzzleId));
        } catch (err) {
          alert((err as Error).message);
        } finally {
          setPending(false);
        }
      }}
    >
      <EyeIcon />
    </button>
  );
}

function EyeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function entryStatus(e: StandingEntry): string {
  if (e.state === 'solved') return e.finalTimeMs !== null ? formatDuration(e.finalTimeMs) : 'çözdü';
  if (e.state === 'open') return 'çözüyor…';
  return 'henüz başlamadı';
}

/** Oyun ekranında, başlığın altında: rakip(ler)in bu bulmacadaki durumu. */
export function RivalLine({ standings, onChange }: { standings: PuzzleStandings; onChange: (s: PuzzleStandings) => void }) {
  const rivals = standings.entries.filter((e) => !e.isMe);
  if (!rivals.length) return null;
  return (
    <div className={styles.rivalLine}>
      {rivals.map((r) => (
        <span key={r.userId} className={styles.rival}>
          <span className="muted">{r.displayName}:</span> <span className={styles.value}>{entryStatus(r)}</span>
          {r.hidden && (
            <RevealButton puzzleId={standings.puzzleId} onRevealed={onChange} label="Rakibin süresini ve ghost'unu göster" />
          )}
        </span>
      ))}
    </div>
  );
}

/** Sonuç ekranı: bulmacanın sıralaması (yalnızca ilk denemeler). */
export function StandingsList({ standings, onChange }: { standings: PuzzleStandings; onChange: (s: PuzzleStandings) => void }) {
  const sorted = [...standings.entries].sort(
    (a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || Number(b.isMe) - Number(a.isMe),
  );
  return (
    <ol className={styles.list}>
      {sorted.map((e) => (
        <li key={e.userId} className={e.isMe ? styles.me : undefined}>
          <span className={styles.rank}>{e.rank === 1 && e.state === 'solved' ? '🏆' : (e.rank ?? '–')}</span>
          <span className={styles.name}>{e.isMe ? `${e.displayName} (sen)` : e.displayName}</span>
          <span className={styles.value}>
            {entryStatus(e)}
            {e.hintsUsed ? <span className="muted"> · {e.hintsUsed} ipucu</span> : null}
          </span>
          {e.hidden && <RevealButton puzzleId={standings.puzzleId} onRevealed={onChange} />}
        </li>
      ))}
    </ol>
  );
}
