/**
 * Replay verisi: bu bulmacayı çözen herkesin ilk denemesinin tüm hamleleri, aktif süreyle.
 *
 * Replay rakamları — yani çözümü — gösterdiği için göz ikonu yetmez: yalnızca bakan kişi
 * bulmacayı (ilk denemede) çözmüşse açılır. Aynı nedenle yanlış rakamları işaretlemek için çözüm de gönderilir.
 *
 * Zaman ekseni gerçek çözüm süresidir (aktif süre, duraklamalar hariç) — hint cezası dahil DEĞİL:
 * replay "nasıl çözdü"yü gösterir; 30 hint × 30 sn'lik boş bekleme anlamsız olurdu. Cezalı süre
 * (finalTimeMs) yalnızca bilgi olarak gelir. Ghost ise sıralamaya göre yarıştığı için cezalı ekseni kullanır.
 */
import { ApiError } from './attempts';
import { query, queryOne } from './db';

/** Sıkıştırılmış hamle: [aktif ms, cell, value, isNote 0/1, byHint 0/1] */
export type PackedMove = [number, number, number, 0 | 1, 0 | 1];

export interface ReplayPlayer {
  userId: string;
  displayName: string;
  isMe: boolean;
  durationMs: number; // gerçek çözüm süresi — replay ekseni
  finalTimeMs: number; // sıralamadaki süre (hint cezası dahil)
  hintsUsed: number;
  moves: PackedMove[];
}

export interface ReplayData {
  solution: string;
  players: ReplayPlayer[];
}

export async function getReplay(userId: string, puzzleId: number): Promise<ReplayData> {
  const solved = await queryOne<{ solution: string }>(
    `SELECT p.solution
       FROM attempts a JOIN puzzles p ON p.id = a.puzzle_id
      WHERE a.user_id = $1 AND a.puzzle_id = $2 AND a.is_first_attempt AND a.status = 'solved'`,
    [userId, puzzleId],
  );
  if (!solved) throw new ApiError(403, 'not_solved', 'Replay için önce bu bulmacayı çözmelisin');

  const rows = await query<{
    user_id: string;
    display_name: string;
    duration_ms: number;
    final_time_ms: number;
    hints_used: number;
    cell: number;
    value: number;
    is_note: boolean;
    by_hint: boolean;
    at_ms: string;
  }>(
    `SELECT a.user_id, u.display_name, a.duration_ms, a.final_time_ms, a.hints_used,
            t.cell, t.value, t.is_note, t.by_hint, t.active_ms AS at_ms
       FROM attempts a
       JOIN users u ON u.id = a.user_id
       JOIN attempt_move_times t ON t.attempt_id = a.id
      WHERE a.puzzle_id = $1 AND a.is_first_attempt AND a.status = 'solved'
      ORDER BY (a.user_id = $2) DESC, u.display_name, a.user_id, t.seq`,
    [puzzleId, userId],
  );

  const players: ReplayPlayer[] = [];
  for (const r of rows) {
    let p = players.at(-1);
    if (!p || p.userId !== r.user_id) {
      p = {
        userId: r.user_id,
        displayName: r.display_name,
        isMe: r.user_id === userId,
        durationMs: r.duration_ms,
        finalTimeMs: r.final_time_ms,
        hintsUsed: r.hints_used,
        moves: [],
      };
      players.push(p);
    }
    p.moves.push([Number(r.at_ms), r.cell, r.value, r.is_note ? 1 : 0, r.by_hint ? 1 : 0]);
  }
  return { solution: solved.solution, players };
}
