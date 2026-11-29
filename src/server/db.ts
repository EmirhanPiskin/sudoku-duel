/**
 * PostgreSQL bağlantı havuzu (node-postgres).
 * Geliştirmede Next.js modülleri sıcak yeniden yükler; havuz globalThis'te tutulur ki
 * her yüklemede yeni havuz açılıp bağlantılar sızmasın.
 */
import { Pool, type PoolClient, type QueryResultRow } from 'pg';

const globalForDb = globalThis as unknown as { pgPool?: Pool };

export function getPool(): Pool {
  if (!globalForDb.pgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL tanımlı değil (.env.local)');
    // Sunucusuz ortamda (Vercel) her örnek kendi küçük havuzunu tutar; boştaki bağlantılar çabuk bırakılsın.
    // Canlıda DATABASE_URL Neon'un havuzlu (pooler) adresi olmalı.
    globalForDb.pgPool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 });
  }
  return globalForDb.pgPool;
}

export async function query<T extends QueryResultRow>(text: string, params: unknown[] = []): Promise<T[]> {
  const res = await getPool().query<T>(text, params);
  return res.rows;
}

export async function queryOne<T extends QueryResultRow>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

/** fn içinde atılan hata ROLLBACK yapar, yoksa COMMIT. */
export async function transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
