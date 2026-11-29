/**
 * Kafa kafaya skor tablosu.
 *
 * Düello = ikimizin de İLK denemede çözdüğü bulmaca (puzzle_leaderboard). Kazanan rank'e göre
 * (kütüphanedeki rozetle aynı kural). Ortalama / en hızlı süreler yalnızca düellolardan hesaplanır:
 *  - adil: herkes aynı bulmaca kümesiyle karşılaştırılır,
 *  - gizlilik: ben çözmediysem rakip süresi zaten görünmez; burada da kullanılmaz.
 * Çözülen bulmaca sayıları herkese açık (kütüphanede de görünüyor).
 */
import { DIFFICULTIES, type Difficulty } from '@/core/difficulty';
import { currentStreak, duelResult, type DuelResult } from '@/core/duel';
import { query } from './db';

export interface DuelAgg {
  duels: number;
  wins: number;
  losses: number;
  draws: number;
  myAvgMs: number | null;
  rivalAvgMs: number | null;
  myBestMs: number | null;
  rivalBestMs: number | null;
  mySolved: number; // ilk denemede çözdüğüm (düello olsun olmasın)
  rivalSolved: number;
}

export interface Duel {
  difficulty: Difficulty;
  number: number;
  myMs: number;
  rivalMs: number;
  result: DuelResult;
  decidedAt: string; // ikinci çözenin bitirdiği an
}

export interface RivalStats {
  userId: string;
  displayName: string;
  total: DuelAgg;
  levels: Record<Difficulty, DuelAgg>;
  streak: { result: DuelResult; length: number } | null;
  recent: Duel[];
}

const emptyAgg = (): DuelAgg => ({
  duels: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  myAvgMs: null,
  rivalAvgMs: null,
  myBestMs: null,
  rivalBestMs: null,
  mySolved: 0,
  rivalSolved: 0,
});

export async function getHeadToHead(userId: string): Promise<RivalStats[]> {
  const rivals = await query<{ id: string; display_name: string }>(
    'SELECT id, display_name FROM users WHERE id <> $1 ORDER BY display_name',
    [userId],
  );
  if (!rivals.length) return [];

  // Düello çiftleri: aynı bulmacada ben × rakip (ikisi de ilk denemede çözmüş)
  const PAIRS = `
    SELECT p.difficulty, p.number, r.user_id AS rival_id,
           m.final_time_ms AS my_ms, r.final_time_ms AS rival_ms,
           m.rank AS my_rank, r.rank AS rival_rank,
           greatest(m.finished_at, r.finished_at) AS decided_at
      FROM puzzle_leaderboard m
      JOIN puzzle_leaderboard r ON r.puzzle_id = m.puzzle_id AND r.user_id <> m.user_id
      JOIN puzzles p ON p.id = m.puzzle_id
     WHERE m.user_id = $1`;

  const [aggRows, solvedRows, pairRows] = await Promise.all([
    // Seviye bazında + rakip toplamı tek geçişte (GROUPING SETS); difficulty NULL = toplam satırı
    query<{
      rival_id: string;
      difficulty: Difficulty | null;
      duels: number;
      wins: number;
      losses: number;
      draws: number;
      my_avg: number | null;
      rival_avg: number | null;
      my_best: number | null;
      rival_best: number | null;
    }>(
      `WITH pairs AS (${PAIRS})
       SELECT rival_id, difficulty,
              count(*)::int                                        AS duels,
              count(*) FILTER (WHERE my_rank < rival_rank)::int    AS wins,
              count(*) FILTER (WHERE my_rank > rival_rank)::int    AS losses,
              count(*) FILTER (WHERE my_rank = rival_rank)::int    AS draws,
              round(avg(my_ms))::int                               AS my_avg,
              round(avg(rival_ms))::int                            AS rival_avg,
              min(my_ms)                                           AS my_best,
              min(rival_ms)                                        AS rival_best
         FROM pairs
        GROUP BY GROUPING SETS ((rival_id, difficulty), (rival_id))`,
      [userId],
    ),
    query<{ user_id: string; difficulty: Difficulty | null; solved: number }>(
      `SELECT lb.user_id, p.difficulty, count(*)::int AS solved
         FROM puzzle_leaderboard lb JOIN puzzles p ON p.id = lb.puzzle_id
        GROUP BY GROUPING SETS ((lb.user_id, p.difficulty), (lb.user_id))`,
    ),
    query<{
      difficulty: Difficulty;
      number: number;
      rival_id: string;
      my_ms: number;
      rival_ms: number;
      my_rank: string;
      rival_rank: string;
      decided_at: Date;
    }>(`${PAIRS} ORDER BY decided_at DESC`, [userId]),
  ]);

  const solved = (uid: string, d: Difficulty | null) =>
    solvedRows.find((r) => r.user_id === uid && r.difficulty === d)?.solved ?? 0;

  return rivals.map((rv) => {
    const aggFor = (d: Difficulty | null): DuelAgg => {
      const r = aggRows.find((x) => x.rival_id === rv.id && x.difficulty === d);
      const base = r
        ? {
            duels: r.duels,
            wins: r.wins,
            losses: r.losses,
            draws: r.draws,
            myAvgMs: r.my_avg,
            rivalAvgMs: r.rival_avg,
            myBestMs: r.my_best,
            rivalBestMs: r.rival_best,
          }
        : emptyAgg();
      return { ...emptyAgg(), ...base, mySolved: solved(userId, d), rivalSolved: solved(rv.id, d) };
    };
    const duels: Duel[] = pairRows
      .filter((p) => p.rival_id === rv.id)
      .map((p) => ({
        difficulty: p.difficulty,
        number: p.number,
        myMs: p.my_ms,
        rivalMs: p.rival_ms,
        result: duelResult(Number(p.my_rank), Number(p.rival_rank)),
        decidedAt: p.decided_at.toISOString(),
      }));
    return {
      userId: rv.id,
      displayName: rv.display_name,
      total: aggFor(null),
      levels: Object.fromEntries(DIFFICULTIES.map((d) => [d, aggFor(d)])) as Record<Difficulty, DuelAgg>,
      streak: currentStreak(duels.map((d) => d.result)),
      recent: duels.slice(0, 10),
    };
  });
}
