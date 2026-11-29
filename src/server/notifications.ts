/**
 * Bildirimler: satırlar trigger'la açılır (006), metin burada okunurken üretilir.
 * Rakip süresi görünürlüğü standings.ts ile aynı: alıcı çözdüyse ya da göz açtıysa.
 */
import type { Difficulty } from '@/core/difficulty';
import { duelResult } from '@/core/duel';
import { rivalSolvedText } from '@/core/notify';
import { query, queryOne } from './db';

export interface NotificationItem {
  id: string;
  text: string;
  url: string;
  puzzleId: number;
  createdAt: string;
  read: boolean;
}

interface Row {
  id: string;
  created_at: Date;
  read_at: Date | null;
  puzzle_id: number;
  difficulty: Difficulty;
  number: number;
  actor_name: string;
  actor_ms: number;
  actor_rank: string | null;
  my_ms: number | null;
  my_rank: string | null;
  revealed: boolean;
}

export async function getNotifications(
  userId: string,
  opts: { attemptId?: string; limit?: number } = {},
): Promise<NotificationItem[]> {
  const rows = await query<Row>(
    `SELECT n.id, n.created_at, n.read_at, n.puzzle_id, p.difficulty, p.number,
            actor.display_name AS actor_name,
            aa.final_time_ms AS actor_ms, al.rank AS actor_rank,
            ml.final_time_ms AS my_ms, ml.rank AS my_rank,
            (r.user_id IS NOT NULL) AS revealed
       FROM notifications n
       JOIN users actor ON actor.id = n.actor_id
       JOIN puzzles p ON p.id = n.puzzle_id
       JOIN attempts aa ON aa.id = n.attempt_id
       LEFT JOIN puzzle_leaderboard al ON al.attempt_id = n.attempt_id
       LEFT JOIN puzzle_leaderboard ml ON ml.puzzle_id = n.puzzle_id AND ml.user_id = n.user_id
       LEFT JOIN puzzle_reveals r ON r.puzzle_id = n.puzzle_id AND r.user_id = n.user_id
      WHERE n.user_id = $1 AND ($2::bigint IS NULL OR n.attempt_id = $2)
      ORDER BY n.id DESC
      LIMIT $3`,
    [userId, opts.attemptId ?? null, opts.limit ?? 50],
  );
  return rows.map((r) => {
    const iSolved = r.my_ms !== null && r.my_rank !== null;
    const visible = iSolved || r.revealed;
    return {
      id: r.id,
      text: rivalSolvedText({
        actorName: r.actor_name,
        difficulty: r.difficulty,
        number: r.number,
        actorMs: visible ? r.actor_ms : null,
        mine:
          iSolved && r.actor_rank !== null
            ? { ms: r.my_ms!, result: duelResult(Number(r.my_rank), Number(r.actor_rank)) }
            : null,
      }),
      url: `/play/${r.difficulty}/${r.number}`,
      puzzleId: r.puzzle_id,
      createdAt: r.created_at.toISOString(),
      read: r.read_at !== null,
    };
  });
}

export async function unreadCount(userId: string): Promise<number> {
  const row = await queryOne<{ n: number }>(
    'SELECT count(*)::int AS n FROM notifications WHERE user_id = $1 AND read_at IS NULL',
    [userId],
  );
  return row?.n ?? 0;
}

/** upTo'ya kadar (dahil) olanları okundu say — liste açıldıktan sonra gelen yeni bildirim okunmamış kalsın. */
export async function markRead(userId: string, upTo: string): Promise<{ unread: number }> {
  if (!/^\d+$/.test(upTo)) return { unread: await unreadCount(userId) };
  await query('UPDATE notifications SET read_at = now() WHERE user_id = $1 AND id <= $2 AND read_at IS NULL', [userId, upTo]);
  return { unread: await unreadCount(userId) };
}
