/**
 * Takılma haritası: bu bulmacayı çözmüş herkesin ilk denemesinde hücre başına harcanan aktif süre.
 *
 * Erişim replay ile aynı: yalnızca bakan kişi o bulmacayı ilk denemede çözdüyse (harita, rakibin
 * nerede takıldığını ve dolaylı olarak sürecini gösterir).
 */
import { ApiError } from './attempts';
import { query, queryOne } from './db';

export interface HeatmapPlayer {
  userId: string;
  displayName: string;
  isMe: boolean;
  durationMs: number;
  cells: number[]; // 81 hücre, ms (verilen hücreler 0)
}

export async function getHeatmaps(userId: string, puzzleId: number): Promise<HeatmapPlayer[]> {
  const solved = await queryOne(
    `SELECT 1 FROM attempts WHERE user_id = $1 AND puzzle_id = $2 AND is_first_attempt AND status = 'solved'`,
    [userId, puzzleId],
  );
  if (!solved) throw new ApiError(403, 'not_solved', 'Takılma haritası için önce bu bulmacayı çözmelisin');

  const rows = await query<{ user_id: string; display_name: string; duration_ms: number; cell: number | null; ms: number | null }>(
    `SELECT a.user_id, u.display_name, a.duration_ms, c.cell, c.ms
       FROM attempts a
       JOIN users u ON u.id = a.user_id
       LEFT JOIN attempt_cell_times c ON c.attempt_id = a.id
      WHERE a.puzzle_id = $1 AND a.is_first_attempt AND a.status = 'solved'
      ORDER BY (a.user_id = $2) DESC, u.display_name, a.user_id`,
    [puzzleId, userId],
  );

  const players: HeatmapPlayer[] = [];
  for (const r of rows) {
    let p = players.at(-1);
    if (!p || p.userId !== r.user_id) {
      p = {
        userId: r.user_id,
        displayName: r.display_name,
        isMe: r.user_id === userId,
        durationMs: r.duration_ms,
        cells: new Array(81).fill(0),
      };
      players.push(p);
    }
    if (r.cell !== null) p.cells[r.cell] = Math.max(0, r.ms ?? 0);
  }
  return players;
}
