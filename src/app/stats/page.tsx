import Link from 'next/link';
import { DIFFICULTIES, DIFFICULTY_LABEL_TR } from '@/core/difficulty';
import type { DuelResult } from '@/core/duel';
import { formatDuration } from '@/core/rules';
import { requireUser } from '@/server/auth';
import { getHeadToHead, type DuelAgg, type RivalStats } from '@/server/stats';
import styles from './stats.module.css';

export const metadata = { title: 'Kafa kafaya · Sudoku Düello' };

const fmt = (ms: number | null) => (ms === null ? '—' : formatDuration(ms));

const STREAK_TEXT: Record<DuelResult, (n: number, rival: string) => string> = {
  win: (n) => (n > 1 ? `🔥 ${n} düellodur kazanıyorsun` : 'Son düelloyu kazandın'),
  loss: (n, rival) => (n > 1 ? `${rival} ${n} düellodur kazanıyor` : `Son düelloyu ${rival} kazandı`),
  draw: (n) => (n > 1 ? `${n} düellodur berabere` : 'Son düello berabere'),
};

const resultLabel = (r: DuelResult, rival: string) => (r === 'win' ? '🏆 Sen' : r === 'loss' ? `🏆 ${rival}` : 'Berabere');

/** İki değerden iyisi (küçük süre) kalın; eşitse ikisi de normal. */
function Pair({ mine, theirs }: { mine: number | null; theirs: number | null }) {
  const better = mine !== null && theirs !== null && mine !== theirs ? (mine < theirs ? 'me' : 'them') : null;
  return (
    <span className={styles.pair}>
      <span className={better === 'me' ? styles.better : undefined}>{fmt(mine)}</span>
      <span className={styles.sep}>/</span>
      <span className={better === 'them' ? styles.better : undefined}>{fmt(theirs)}</span>
    </span>
  );
}

function LevelRow({ label, agg, total }: { label: string; agg: DuelAgg; total?: boolean }) {
  return (
    <tr className={total ? styles.totalRow : undefined}>
      <th scope="row">
        {label}
        <span className={styles.solved}>
          {agg.mySolved} / {agg.rivalSolved} çözüldü
        </span>
      </th>
      <td className={styles.score}>
        {agg.duels ? (
          <>
            <strong>{agg.wins}</strong>–<strong>{agg.losses}</strong>
            {agg.draws > 0 && <span className={styles.draws}> ({agg.draws}=)</span>}
          </>
        ) : (
          <span className="muted">—</span>
        )}
      </td>
      <td>
        <Pair mine={agg.myAvgMs} theirs={agg.rivalAvgMs} />
      </td>
      <td>
        <Pair mine={agg.myBestMs} theirs={agg.rivalBestMs} />
      </td>
    </tr>
  );
}

function RivalSection({ r }: { r: RivalStats }) {
  const t = r.total;
  const decided = t.wins + t.losses + t.draws;
  return (
    <section className="stack">
      <div className={`card ${styles.hero}`}>
        <div className={styles.heroScore} aria-label={`Sen ${t.wins}, ${r.displayName} ${t.losses}`}>
          <span className={styles.heroSide}>
            <span className={styles.heroName}>Sen</span>
            <span className={styles.heroNum}>{t.wins}</span>
          </span>
          <span className={styles.heroDash}>–</span>
          <span className={styles.heroSide}>
            <span className={styles.heroNum}>{t.losses}</span>
            <span className={styles.heroName}>{r.displayName}</span>
          </span>
        </div>
        {decided > 0 && (
          // Galibiyet payı: iki kategori, uçlarda doğrudan etiketli (renk tek başına taşımıyor)
          <div className={styles.split} aria-hidden>
            {t.wins > 0 && <span className={styles.splitMe} style={{ flexGrow: t.wins }} />}
            {t.draws > 0 && <span className={styles.splitDraw} style={{ flexGrow: t.draws }} />}
            {t.losses > 0 && <span className={styles.splitThem} style={{ flexGrow: t.losses }} />}
          </div>
        )}
        <p className={styles.heroMeta}>
          {t.duels} düello{t.draws > 0 && ` · ${t.draws} berabere`}
          {r.streak && <> · {STREAK_TEXT[r.streak.result](r.streak.length, r.displayName)}</>}
        </p>
      </div>

      <div className="card">
        <table className={styles.table}>
          <caption className={styles.caption}>
            Seviye bazında · süreler yalnızca ikinizin de çözdüğü bulmacalardan · <span className={styles.capKey}>sen / {r.displayName}</span>
          </caption>
          <thead>
            <tr>
              <th scope="col">Seviye</th>
              <th scope="col">Skor</th>
              <th scope="col">Ortalama</th>
              <th scope="col">En hızlı</th>
            </tr>
          </thead>
          <tbody>
            {DIFFICULTIES.map((d) => (
              <LevelRow key={d} label={DIFFICULTY_LABEL_TR[d]} agg={r.levels[d]} />
            ))}
            <LevelRow label="Toplam" agg={t} total />
          </tbody>
        </table>
      </div>

      <div className="card stack">
        <strong>Son düellolar</strong>
        {r.recent.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Henüz ikinizin de çözdüğü bulmaca yok.
          </p>
        ) : (
          <ol className={styles.recent}>
            {r.recent.map((d) => (
              <li key={`${d.difficulty}-${d.number}`}>
                <Link href={`/play/${d.difficulty}/${d.number}`} className={styles.recentLink}>
                  {DIFFICULTY_LABEL_TR[d.difficulty]} #{d.number}
                </Link>
                <Pair mine={d.myMs} theirs={d.rivalMs} />
                <span className={`${styles.result} ${styles[d.result]}`}>{resultLabel(d.result, r.displayName)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

export default async function StatsPage() {
  const user = await requireUser();
  const rivals = await getHeadToHead(user.id);
  return (
    <main className="stack">
      <Link href="/" className="muted" style={{ textDecoration: 'none' }}>
        ← Kütüphane
      </Link>
      <h1>Kafa kafaya</h1>
      {rivals.length === 0 ? (
        <p className="muted">Henüz rakip yok.</p>
      ) : (
        rivals.map((r) => <RivalSection key={r.userId} r={r} />)
      )}
    </main>
  );
}
