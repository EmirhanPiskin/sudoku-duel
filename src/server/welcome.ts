import { query, queryOne } from './db';

export interface WelcomeData {
  note: string | null; // rakibin bıraktığı kişisel not (CLI: npm run user:note)
  rival: { displayName: string; solved: number } | null; // ilk rakip + ilk denemede çözdüğü bulmaca sayısı
}

/** Hoş geldin ekranının verisi — tek sorgu. "Kim kaç bulmaca çözdü" zaten herkese açık (gizli olan yalnızca süreler). */
export async function getWelcome(userId: string): Promise<WelcomeData> {
  const row = await queryOne<{ note: string | null; rival_name: string | null; rival_solved: string | null }>(
    `SELECT me.welcome_note AS note, r.display_name AS rival_name,
            (SELECT count(*) FROM puzzle_leaderboard l WHERE l.user_id = r.id) AS rival_solved
       FROM users me
       LEFT JOIN LATERAL (SELECT id, display_name FROM users WHERE id <> me.id ORDER BY created_at LIMIT 1) r ON true
      WHERE me.id = $1`,
    [userId],
  );
  return {
    note: row?.note ?? null,
    rival: row?.rival_name ? { displayName: row.rival_name, solved: Number(row.rival_solved ?? 0) } : null,
  };
}

/** Bir kez: ilk işaretleme zamanı korunur. */
export async function markWelcomed(userId: string): Promise<void> {
  await query('UPDATE users SET welcomed_at = COALESCE(welcomed_at, now()) WHERE id = $1', [userId]);
}
