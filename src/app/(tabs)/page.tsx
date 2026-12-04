import Link from 'next/link';
import { DIFFICULTIES, DIFFICULTY_LABEL_TR, type Difficulty } from '@/core/difficulty';
import { requireUser } from '@/server/auth';
import { getStandings, headToHead } from '@/server/standings';
import { logoutAction } from '@/app/actions';
import { Brand } from '@/app/components/brand';
import styles from './home.module.css';
import { LibraryGrid } from './library-grid';

// Kütüphane: seviye sekmeleri + 50 numaralı kart. Veri tek sorguda (getStandings), görünürlük sunucuda süzülmüş.
export default async function LibraryPage({ searchParams }: PageProps<'/'>) {
  const user = await requireUser();
  const { d } = await searchParams;
  const difficulty: Difficulty = DIFFICULTIES.includes(d as Difficulty) ? (d as Difficulty) : 'easy';

  const all = await getStandings(user.id);
  const rivalName = all[0]?.entries.find((e) => !e.isMe)?.displayName ?? null;
  const score = headToHead(all);
  const solvedBy = (level: Difficulty) =>
    all.filter((p) => p.difficulty === level && p.entries.some((e) => e.isMe && e.state === 'solved')).length;

  return (
    <main className="stack">
      <div className="row">
        <Brand />
        <form action={logoutAction}>
          <button type="submit" className={`ghost ${styles.logout}`}>Çıkış</button>
        </form>
      </div>

      <div className={styles.hello}>
        <h1>Merhaba, {user.displayName}</h1>
        {rivalName && (
          <Link href="/stats" className={styles.score} title="Kafa kafaya skor tablosu">
            <span>Sen</span> <strong className={styles.scoreMe}>{score.wins}</strong> –{' '}
            <strong className={styles.scoreRival}>{score.losses}</strong> <span>{rivalName}</span>
            {score.draws > 0 && <span className="muted"> · {score.draws} berabere</span>}
            <span className={styles.scoreMore}> · tablo →</span>
          </Link>
        )}
      </div>

      <nav className={styles.tabs} aria-label="Zorluk">
        {DIFFICULTIES.map((level) => (
          <Link
            key={level}
            href={`/?d=${level}`}
            className={`${styles.tab} ${level === difficulty ? styles.tabOn : ''}`}
            aria-current={level === difficulty ? 'page' : undefined}
          >
            {DIFFICULTY_LABEL_TR[level]}
            <span className={styles.tabCount}>
              {solvedBy(level)}/{all.filter((p) => p.difficulty === level).length}
            </span>
          </Link>
        ))}
      </nav>

      {all.length === 0 ? (
        <p className="muted">Bulmaca yok — npm run db:seed</p>
      ) : (
        <LibraryGrid key={difficulty} initial={all.filter((p) => p.difficulty === difficulty)} />
      )}
    </main>
  );
}
