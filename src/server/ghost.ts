/**
 * Ghost modu: rakibin bu bulmacadaki ilk (çözülmüş) denemesinin zamana göre ilerlemesi.
 *
 * Görünürlük standings.ts ile aynı kural — süresi bana görünen rakiplerin ghost'u gelir
 * (süreyi dolaylı açık ettiği için). Hücre/rakam bilgisi gönderilmez, yalnızca [süre, dolu hücre] noktaları.
 */
import { parseGrid } from '@/core/grid';
import { progressTimeline, type ProgressPoint } from '@/core/progress';
import { HINT_PENALTY_MS } from '@/core/rules';
import { query, queryOne } from './db';
import { getPuzzleStandings } from './standings';

export interface Ghost {
  userId: string;
  displayName: string;
  totalCells: number; // doldurulacak hücre sayısı (81 − givens)
  finalTimeMs: number;
  points: ProgressPoint[];
}

export async function getGhosts(userId: string, puzzleId: number): Promise<Ghost[]> {
  const standings = await getPuzzleStandings(userId, puzzleId);
  const visible = standings.entries.filter((e) => !e.isMe && e.state === 'solved' && e.finalTimeMs !== null);
  if (!visible.length) return [];

  const puzzle = await queryOne<{ givens: string }>('SELECT givens FROM puzzles WHERE id = $1', [puzzleId]);
  const givens = parseGrid(puzzle!.givens);
  const totalCells = givens.filter((v) => v === 0).length;

  const rows = await query<{ user_id: string; cell: number; value: number; is_note: boolean; at_ms: string }>(
    `SELECT a.user_id, t.cell, t.value, t.is_note, t.active_ms + t.hints_so_far * $3::bigint AS at_ms
       FROM attempts a
       JOIN attempt_move_times t ON t.attempt_id = a.id
      WHERE a.puzzle_id = $1 AND a.is_first_attempt AND a.status = 'solved'
        AND a.user_id = ANY($2::bigint[])
      ORDER BY a.user_id, t.seq`,
    [puzzleId, visible.map((e) => e.userId), HINT_PENALTY_MS],
  );

  return visible.map((e) => {
    const moves = rows
      .filter((r) => r.user_id === e.userId)
      .map((r) => ({ cell: r.cell, value: r.value, isNote: r.is_note, atMs: Number(r.at_ms) }));
    return {
      userId: e.userId,
      displayName: e.displayName,
      totalCells,
      finalTimeMs: e.finalTimeMs!,
      points: progressTimeline(givens, moves),
    };
  });
}
