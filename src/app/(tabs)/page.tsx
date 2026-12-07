import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DIFFICULTIES, DIFFICULTY_LABEL_TR, type Difficulty } from '@/core/difficulty';
import { requireUser } from '@/server/auth';
import { getStandings, headToHead } from '@/server/standings';
import { logoutAction } from '@/app/actions';
import { Brand } from '@/app/components/brand';
import { ThemeToggle } from '@/app/components/theme-toggle';
import styles from './home.module.css';
import { LibraryGrid } from './library-grid';
import { outcomeOf } from './outcome';

const UP_NEXT_LIMIT = 8; // yatay şerit, kaydırılarak görülür

// Kütüphane: sıradakiler + seviye sekmeleri + 50 numaralı kart. Veri tek sorguda (getStandings), görünürlük sunucuda süzülmüş.
export default async function LibraryPage({ searchParams }: PageProps<'/'>) {
  const user = await requireUser();
  if (!user.welcomed) redirect('/welcome'); // ilk giriş: hoş geldin ekranı (bir kez)
  const { d } = await searchParams;
  const difficulty: Difficulty = DIFFICULTIES.includes(d as Difficulty) ? (d as Difficulty) : 'easy';

  const all = await getStandings(user.id);
  const rivalName = all[0]?.entries.find((e) => !e.isMe)?.displayName ?? null;
  const score = headToHead(all);
  const solvedBy = (level: Difficulty) =>
    all.filter((p) => p.difficulty === level && p.entries.some((e) => e.isMe && e.state === 'solved')).length;

  // Sıradakiler: önce yarım bıraktıklarım, sonra rakibin çözüp benim henüz açmadıklarım (seviye + numara sırasıyla)
  const withOutcome = all.map((p) => ({
    p,
    outcome: outcomeOf(
      p.entries.find((e) => e.isMe),
      p.entries.filter((e) => !e.isMe),
    ),
  }));
  const open = withOutcome.filter((x) => x.outcome === 'open');
  const theirs = withOutcome.filter((x) => x.outcome === 'theirs');
  const upNext = [...open, ...theirs].slice(0, UP_NEXT_LIMIT);
  const more = open.length + theirs.length - upNext.length;

  return (
    <main className="stack">
      <div className="row">
        <Brand />
        <div className={styles.headActions}>
          <ThemeToggle initial={user.theme} />
          <form action={logoutAction}>
            <button type="submit" className={`ghost ${styles.logout}`}>Çıkış</button>
          </form>
        </div>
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

      {upNext.length > 0 && (
        <section aria-labelledby="upnext">
          <h2 id="upnext" className={styles.sectionTitle}>Sıradakiler</h2>
          <ul className={styles.upNext}>
            {upNext.map(({ p, outcome }) => {
              const rival = p.entries.find((e) => !e.isMe && e.state === 'solved');
              return (
                <li key={p.puzzleId}>
                  <Link href={`/play/${p.difficulty}/${p.number}`} className={`${styles.upItem} ${styles[outcome]}`}>
                    <span className={styles.upNum}>{p.number}</span>
                    <span className={styles.upText}>
                      <strong>
                        {DIFFICULTY_LABEL_TR[p.difficulty]} #{p.number}
                      </strong>
                      <span className={styles.upSub}>
                        {outcome === 'open' ? 'Yarım kaldı' : `${rival?.displayName ?? 'Rakip'} çözdü, sıran!`}
                      </span>
                    </span>
                    <span className={styles.upGo} aria-hidden>→</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {more > 0 && <p className={styles.upMore}>+{more} bulmaca daha seni bekliyor</p>}
        </section>
      )}

      <nav className={styles.tabs} aria-label="Zorluk">
        {DIFFICULTIES.map((level) => {
          const total = all.filter((p) => p.difficulty === level).length;
          const mine = solvedBy(level);
          return (
            <Link
              key={level}
              href={`/?d=${level}`}
              className={`${styles.tab} ${level === difficulty ? styles.tabOn : ''}`}
              aria-current={level === difficulty ? 'page' : undefined}
            >
              {DIFFICULTY_LABEL_TR[level]}
              <span className={styles.tabCount}>
                {mine}/{total}
              </span>
              <span className={styles.tabBar} aria-hidden>
                <span style={{ width: `${total ? (mine / total) * 100 : 0}%` }} />
              </span>
            </Link>
          );
        })}
      </nav>

      {all.length === 0 ? (
        <p className="muted">Bulmaca yok — npm run db:seed</p>
      ) : (
        <LibraryGrid key={difficulty} initial={all.filter((p) => p.difficulty === difficulty)} />
      )}
    </main>
  );
}
