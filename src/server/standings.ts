/**
 * Bulmaca başına durum ve sıralama — görünürlük kuralı burada, tek yerde:
 *
 *  - Kimin çözdüğü / çözmekte olduğu herkese açık (kütüphanede "o çözdü").
 *  - Başkasının süresi (ve hint sayısı) yalnızca bakan kişi o bulmacayı çözdüyse
 *    ya da göz ikonuyla açtıysa (puzzle_reveals) gönderilir. Gizliyse alan hiç gelmez.
 *
 * Sıralamaya yalnızca ilk deneme girer (puzzle_leaderboard görünümü).
 * Şimdilik "rakipler" = diğer tüm kullanıcılar; grup/lig gelirse burada kapsam daraltılır.
 */
import type { Difficulty } from '@/core/difficulty';
import { query } from './db';
import { ApiError } from './attempts';

export type EntryState = 'none' | 'open' | 'solved';

export interface StandingEntry {
  userId: string;
  displayName: string;
  isMe: boolean;
  state: EntryState;
  rank: number | null; // yalnızca çözenlerde
  finalTimeMs: number | null; // gizliyse ya da çözülmediyse null
  hintsUsed: number | null;
  hidden: boolean; // çözdü ama süresi bana gizli
}

export interface PuzzleStandings {
  puzzleId: number;
  difficulty: Difficulty;
  number: number;
  revealed: boolean; // göz ikonuna basmışım
  entries: StandingEntry[]; // önce ben, sonra diğerleri (ada göre)
}

interface Row {
  puzzle_id: number;
  difficulty: Difficulty;
  number: number;
  revealed: boolean;
  user_id: string;
  display_name: string;
  is_me: boolean;
  state: EntryState;
  rank: string | null;
  visible: boolean;
  final_time_ms: number | null;
  hints_used: number | null;
}

/** puzzleId verilmezse tüm bulmacalar (kütüphane). */
export async function getStandings(userId: string, puzzleId?: number): Promise<PuzzleStandings[]> {
  const rows = await query<Row>(
    `WITH first AS (
       SELECT puzzle_id, user_id, status, final_time_ms, hints_used
         FROM attempts
        WHERE is_first_attempt AND ($2::int IS NULL OR puzzle_id = $2)
     ),
     viewer AS (
       -- Bakan kişi bu bulmacada rakip süresini görebilir mi?
       SELECT p.id AS puzzle_id,
              (r.user_id IS NOT NULL) AS revealed,
              (r.user_id IS NOT NULL OR mine.status = 'solved') AS can_see
         FROM puzzles p
         LEFT JOIN puzzle_reveals r ON r.puzzle_id = p.id AND r.user_id = $1
         LEFT JOIN first mine ON mine.puzzle_id = p.id AND mine.user_id = $1
        WHERE $2::int IS NULL OR p.id = $2
     )
     SELECT p.id AS puzzle_id, p.difficulty, p.number, v.revealed,
            u.id AS user_id, u.display_name, (u.id = $1) AS is_me,
            CASE f.status WHEN 'solved' THEN 'solved' WHEN 'in_progress' THEN 'open' ELSE 'none' END AS state,
            lb.rank,
            (u.id = $1 OR v.can_see) AS visible,
            CASE WHEN u.id = $1 OR v.can_see THEN f.final_time_ms END AS final_time_ms,
            CASE WHEN u.id = $1 OR v.can_see THEN f.hints_used END AS hints_used
       FROM puzzles p
       JOIN viewer v ON v.puzzle_id = p.id
      CROSS JOIN users u
       LEFT JOIN first f ON f.puzzle_id = p.id AND f.user_id = u.id
       LEFT JOIN puzzle_leaderboard lb ON lb.puzzle_id = p.id AND lb.user_id = u.id
      ORDER BY p.difficulty, p.number, (u.id = $1) DESC, u.display_name`,
    [userId, puzzleId ?? null],
  );

  const out: PuzzleStandings[] = [];
  for (const r of rows) {
    let cur = out.at(-1);
    if (!cur || cur.puzzleId !== r.puzzle_id) {
      cur = { puzzleId: r.puzzle_id, difficulty: r.difficulty, number: r.number, revealed: r.revealed, entries: [] };
      out.push(cur);
    }
    const solved = r.state === 'solved';
    cur.entries.push({
      userId: r.user_id,
      displayName: r.display_name,
      isMe: r.is_me,
      state: r.state,
      rank: r.rank === null ? null : Number(r.rank),
      finalTimeMs: solved && r.visible ? r.final_time_ms : null,
      hintsUsed: solved && r.visible ? r.hints_used : null,
      hidden: solved && !r.visible,
    });
  }
  return out;
}

export async function getPuzzleStandings(userId: string, puzzleId: number): Promise<PuzzleStandings> {
  const [s] = await getStandings(userId, puzzleId);
  if (!s) throw new ApiError(404, 'not_found', 'Bulmaca bulunamadı');
  return s;
}

/**
 * Göz ikonu: rakip süresini aç. Yalnızca başka biri çözmüşse anlamlı (yoksa ileride çözülecek
 * bir sürenin önceden "açık" sayılmasını istemeyiz). İlk deneme sürüyorsa işaretlenir.
 */
export async function revealOpponent(userId: string, puzzleId: number): Promise<PuzzleStandings> {
  const [row] = await query<{ ok: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM attempts
        WHERE puzzle_id = $2 AND user_id <> $1 AND is_first_attempt AND status = 'solved'
     ) AS ok`,
    [userId, puzzleId],
  );
  if (!row?.ok) throw new ApiError(409, 'nothing_to_reveal', 'Rakip bu bulmacayı henüz çözmedi');

  // Tek ifadede: kaydı ekle, sürmekte olan ilk denemeyi işaretle, olayı yaz (yalnızca ilk açılışta)
  await query(
    `WITH ins AS (
       INSERT INTO puzzle_reveals (user_id, puzzle_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING
       RETURNING 1
     ),
     marked AS (
       UPDATE attempts SET opponent_revealed = true
        WHERE user_id = $1 AND puzzle_id = $2 AND is_first_attempt AND status = 'in_progress'
          AND EXISTS (SELECT 1 FROM ins)
       RETURNING id
     )
     INSERT INTO attempt_events (attempt_id, type)
     SELECT id, 'reveal_opponent' FROM marked`,
    [userId, puzzleId],
  );
  return getPuzzleStandings(userId, puzzleId);
}

/** Kafa kafaya özet: ikimizin de çözdüğü bulmacalarda kim önde (beraberlik = aynı rank). */
export function headToHead(all: PuzzleStandings[]): { wins: number; losses: number; draws: number } {
  let wins = 0;
  let losses = 0;
  let draws = 0;
  for (const p of all) {
    const me = p.entries.find((e) => e.isMe);
    if (!me || me.state !== 'solved') continue;
    for (const other of p.entries) {
      if (other.isMe || other.state !== 'solved' || me.rank === null || other.rank === null) continue;
      if (me.rank < other.rank) wins++;
      else if (me.rank > other.rank) losses++;
      else draws++;
    }
  }
  return { wins, losses, draws };
}
