'use client';

import { progressAt, timeToReach } from '@/core/progress';
import { formatDuration } from '@/core/rules';
import type { Ghost } from '@/server/ghost';
import styles from './ghost.module.css';

function Bar({ label, filled, total, ghost, note }: { label: string; filled: number; total: number; ghost?: boolean; note?: string | null }) {
  const pct = total ? Math.min(100, (filled / total) * 100) : 0;
  return (
    <div className={styles.row}>
      <span className={styles.label}>{label}</span>
      <span className={styles.track} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={filled} aria-label={label}>
        <span className={`${styles.fill} ${ghost ? styles.ghostFill : ''}`} style={{ width: `${pct}%` }} />
      </span>
      <span className={styles.count}>
        {filled}/{total}
      </span>
      {note && <span className={styles.note}>{note}</span>}
    </div>
  );
}

/**
 * Ghost çubukları: benim dolu hücrem vs rakibin aynı ekran süresindeki dolu hücresi.
 * Fark: rakip şu anki doluluğuma ne zaman ulaşmıştı → o kadar öndeyim/gerideyim.
 */
export function GhostBars({
  ghosts,
  myFilled,
  myMs,
  onHide,
}: {
  ghosts: Ghost[];
  myFilled: number;
  myMs: number;
  onHide: () => void;
}) {
  const total = ghosts[0].totalCells;
  return (
    <section className={styles.box} aria-label="Ghost modu">
      <Bar label="Sen" filled={myFilled} total={total} />
      {ghosts.map((g) => {
        const done = myMs >= g.finalTimeMs;
        const reach = myFilled > 0 ? timeToReach(g.points, myFilled) : null;
        const diff = reach === null ? null : myMs - reach;
        let note: string | null = null;
        if (done) note = `bitirdi · ${formatDuration(g.finalTimeMs)}`;
        else if (diff !== null && Math.abs(diff) >= 1000) {
          note = diff > 0 ? `${formatDuration(diff)} gerideysin` : `${formatDuration(-diff)} öndesin`;
        }
        return (
          <Bar
            key={g.userId}
            label={g.displayName}
            filled={done ? total : progressAt(g.points, myMs)}
            total={total}
            ghost
            note={note}
          />
        );
      })}
      <button type="button" className={styles.hide} onClick={onHide} aria-label="Ghost'u gizle" title="Ghost'u gizle">
        ×
      </button>
    </section>
  );
}

export function GhostShowButton({ onShow }: { onShow: () => void }) {
  return (
    <button type="button" className={styles.show} onClick={onShow}>
      Ghost'u göster
    </button>
  );
}
