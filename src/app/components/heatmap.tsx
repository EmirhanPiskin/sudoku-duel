'use client';

import { useState } from 'react';
import { colOf, rowOf } from '@/core/grid';
import { formatDuration } from '@/core/rules';
import type { HeatmapPlayer } from '@/server/heatmap';
import styles from './heatmap.module.css';

const BINS = 5;

/**
 * Kademe: tüm oyuncular için ORTAK ölçek (karşılaştırma anlamlı olsun), karekök ile —
 * süreler çok çarpık dağılır (tek bir takılınan hücre gerisini soldurmasın).
 * Verilen hücreler 0; verilmeyen her hücre en az 1. kademe.
 */
function binOf(ms: number, max: number): number {
  if (max <= 0) return 1;
  return Math.min(BINS, Math.max(1, Math.ceil(Math.sqrt(ms / max) * BINS)));
}

/** k. kademenin üst sınırı (ms) — lejant için binOf'un tersi. */
const binUpper = (k: number, max: number) => max * (k / BINS) ** 2;

const cellName = (i: number) => `satır ${rowOf(i) + 1}, sütun ${colOf(i) + 1}`;

export function Heatmap({ players, values, givens }: { players: HeatmapPlayer[]; values: number[]; givens: boolean[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const max = Math.max(0, ...players.flatMap((p) => p.cells.filter((_, i) => !givens[i])));

  return (
    <section className={`card stack ${styles.box}`} aria-label="Takılma haritası">
      <div>
        <strong>Takılma haritası</strong>
        <p className="muted" style={{ margin: 0, fontSize: '0.8125rem' }}>
          Her hücreye yazmadan önce harcanan süre. Koyu = daha uzun. Bir hücreye dokun.
        </p>
      </div>

      <div className={styles.boards} style={{ '--cols': Math.min(players.length, 2) } as React.CSSProperties}>
        {players.map((p) => {
          const top = p.cells
            .map((ms, i) => ({ ms, i }))
            .filter((c) => !givens[c.i])
            .sort((a, b) => b.ms - a.ms)
            .slice(0, 3);
          return (
            <div key={p.userId} className={styles.player}>
              <div className={styles.head}>
                <span className={styles.name}>{p.isMe ? 'Sen' : p.displayName}</span>
                <span className={styles.total}>{formatDuration(p.durationMs)}</span>
              </div>
              <div className={styles.gridWrap}>
                <div className={styles.grid} role="grid" aria-label={`${p.isMe ? 'Senin' : p.displayName} takılma haritası`}>
                  {values.map((v, i) => {
                    const bin = givens[i] ? 0 : binOf(p.cells[i], max);
                    const cls = [
                      styles.cell,
                      styles[`b${bin}`],
                      i === selected && styles.selected,
                      colOf(i) % 3 === 2 && colOf(i) !== 8 && styles.boxRight,
                      rowOf(i) % 3 === 2 && rowOf(i) !== 8 && styles.boxBottom,
                    ]
                      .filter(Boolean)
                      .join(' ');
                    return (
                      <button
                        key={i}
                        type="button"
                        className={cls}
                        onClick={() => setSelected(givens[i] || i === selected ? null : i)}
                        title={givens[i] ? undefined : formatDuration(p.cells[i])}
                        aria-label={givens[i] ? `${cellName(i)}: verilen ${v}` : `${cellName(i)}: ${v}, ${formatDuration(p.cells[i])}`}
                      >
                        {v}
                      </button>
                    );
                  })}
                </div>
              </div>
              {/* Metin karşılığı: renge bakmadan da okunabilsin */}
              <ol className={styles.top} aria-label="En çok takılınan hücreler">
                {top.map((c) => (
                  <li key={c.i}>
                    <button type="button" className={styles.topBtn} onClick={() => setSelected(c.i)}>
                      ({rowOf(c.i) + 1},{colOf(c.i) + 1})
                    </button>{' '}
                    <span className={styles.topMs}>{formatDuration(c.ms)}</span>
                  </li>
                ))}
              </ol>
            </div>
          );
        })}
      </div>

      <p className={styles.detail} role="status">
        {selected === null ? (
          <span className="muted">Hücre seçilmedi</span>
        ) : (
          <>
            <span className="muted">({rowOf(selected) + 1},{colOf(selected) + 1}) · </span>
            {players.map((p, k) => (
              <span key={p.userId}>
                {k > 0 && ' · '}
                {p.isMe ? 'Sen' : p.displayName} <strong>{formatDuration(p.cells[selected])}</strong>
              </span>
            ))}
          </>
        )}
      </p>

      <div className={styles.legend} aria-label="Renk ölçeği">
        {Array.from({ length: BINS }, (_, k) => (
          <span key={k} className={styles.legendItem}>
            <span className={`${styles.swatch} ${styles[`b${k + 1}`]}`} />
            {k === BINS - 1 ? `≤ ${formatDuration(max)}` : `≤ ${formatDuration(binUpper(k + 1, max))}`}
          </span>
        ))}
      </div>
    </section>
  );
}
