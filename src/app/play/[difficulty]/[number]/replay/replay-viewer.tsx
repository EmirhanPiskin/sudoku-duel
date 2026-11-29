'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { hasNote } from '@/core/board';
import { colOf, parseGrid, rowOf } from '@/core/grid';
import { frameAt, type ReplayFrame, type ReplayMove } from '@/core/replay';
import { formatDuration } from '@/core/rules';
import type { ReplayPlayer } from '@/server/replay';
import styles from './replay.module.css';

const SPEEDS = [1, 5, 10, 30, 60];
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

interface Props {
  label: string;
  difficulty: string;
  number: number;
  givens: string;
  solution: string;
  players: ReplayPlayer[];
}

/** Herkesin ilk denemesi aynı zaman çizelgesinde (gerçek çözüm süresi, hint cezası hariç) yan yana oynar. */
export function ReplayViewer({ label, difficulty, number, givens: givensStr, solution: solutionStr, players }: Props) {
  const givens = useMemo(() => parseGrid(givensStr), [givensStr]);
  const solution = useMemo(() => parseGrid(solutionStr), [solutionStr]);
  const totalCells = useMemo(() => givens.filter((v) => v === 0).length, [givens]);
  const tracks = useMemo(
    () =>
      players.map((p) => ({
        ...p,
        unpacked: p.moves.map(
          ([atMs, cell, value, isNote, byHint]): ReplayMove => ({ atMs, cell, value, isNote: isNote === 1, byHint: byHint === 1 }),
        ),
      })),
    [players],
  );
  const duration = Math.max(0, ...players.map((p) => p.durationMs));

  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(10);

  // Oynatma döngüsü: gerçek geçen süre × hız
  const speedRef = useRef(speed);
  speedRef.current = speed;
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) * speedRef.current;
      last = now;
      setT((cur) => {
        const next = Math.min(duration, cur + dt);
        if (next >= duration) setPlaying(false);
        return next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, duration]);

  const togglePlay = () => {
    if (!playing && t >= duration) setT(0); // sondaysa baştan
    setPlaying((p) => !p);
  };

  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e) => {
    // Odak bir düğmedeyse boşluk o düğmeye basar; kaydırıcıda oklar kaydırıcıyı oynatır
    if (e.target instanceof HTMLButtonElement) return;
    if (e.target instanceof HTMLInputElement && e.key !== ' ') return;
    if (e.key === ' ') {
      e.preventDefault();
      togglePlay();
    } else if (e.key === 'ArrowRight') setT((c) => Math.min(duration, c + 5000));
    else if (e.key === 'ArrowLeft') setT((c) => Math.max(0, c - 5000));
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const frames = tracks.map((tr) => frameAt(givens, tr.unpacked, t, solution));

  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <Link href={`/play/${difficulty}/${number}`} className={styles.back} aria-label="Bulmacaya dön">←</Link>
        <strong className={styles.title}>{label} · Replay</strong>
        <span className={styles.clock}>
          {formatDuration(t)} <span className="muted">/ {formatDuration(duration)}</span>
        </span>
      </header>

      <div className={styles.boards} style={{ '--cols': Math.min(tracks.length, 2) } as React.CSSProperties}>
        {tracks.map((tr, k) => {
          const f = frames[k];
          const done = t >= tr.durationMs;
          const filled = f.board.values.reduce((n, v, i) => n + (v !== 0 && !f.board.givens[i] ? 1 : 0), 0);
          return (
            <section key={tr.userId} className={styles.player}>
              <div className={styles.playerHead}>
                <span className={styles.name}>{tr.isMe ? `${tr.displayName} (sen)` : tr.displayName}</span>
                <span className={styles.playerTime}>
                  {done ? `✓ ${formatDuration(tr.durationMs)}` : `${filled}/${totalCells}`}
                </span>
              </div>
              <MiniGrid frame={f} />
              {tr.hintsUsed > 0 && (
                <div className={styles.meta}>
                  {tr.hintsUsed} ipucu · sıralamada {formatDuration(tr.finalTimeMs)}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <section className={styles.controls}>
        <input
          type="range"
          className={styles.scrub}
          min={0}
          max={duration}
          step={100}
          value={t}
          onChange={(e) => setT(Number(e.target.value))}
          aria-label="Zaman"
        />
        <div className={styles.buttons}>
          <button type="button" className="ghost" onClick={() => setT(0)} aria-label="Başa sar">⏮</button>
          <button type="button" onClick={togglePlay} className={styles.play}>
            {playing ? '❚❚ Durdur' : t >= duration ? '↻ Baştan' : '▶ Oynat'}
          </button>
          <div className={styles.speeds} role="group" aria-label="Hız">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                className={`${styles.speed} ${s === speed ? styles.speedOn : ''}`}
                onClick={() => setSpeed(s)}
                aria-pressed={s === speed}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>
        <p className={styles.legend}>
          <span className={styles.swLast} /> son hamle · <span className={styles.swHint} /> ipucuyla açılan · <span className={styles.swWrong} /> yanlış rakam · boşluk: oynat/durdur · ←/→: 5 sn
        </p>
      </section>
    </main>
  );
}

function MiniGrid({ frame }: { frame: ReplayFrame }) {
  const { board, hinted, wrong, lastCell } = frame;
  return (
    <div className={styles.gridWrap}>
      <div className={styles.grid}>
        {board.values.map((v, i) => {
          const cls = [
            styles.cell,
            board.givens[i] ? styles.given : styles.entered,
            hinted[i] && styles.hinted,
            wrong[i] && styles.wrong,
            i === lastCell && styles.last,
            colOf(i) % 3 === 2 && colOf(i) !== 8 && styles.boxRight,
            rowOf(i) % 3 === 2 && rowOf(i) !== 8 && styles.boxBottom,
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <div key={i} className={cls}>
              {v !== 0 ? (
                v
              ) : board.notes[i] ? (
                <span className={styles.notes}>
                  {DIGITS.map((d) => (
                    <span key={d}>{hasNote(board, i, d) ? d : ''}</span>
                  ))}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
