/**
 * Bulmaca havuzunu yükler: data/seed.sql (npm run build:puzzles üretir).
 * Tekrar çalıştırmak güvenli — var olan (difficulty, number) satırlarına dokunmaz.
 *
 * Çalıştırma: npm run db:seed   (önce: npm run db:migrate)
 */
import './lib/env';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from 'pg';

const sql = readFileSync(join(import.meta.dirname, '..', 'data', 'seed.sql'), 'utf8');
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(sql); // dosya kendi BEGIN/COMMIT'ini içeriyor
  const { rows } = await client.query<{ difficulty: string; n: string }>(
    'SELECT difficulty, count(*) AS n FROM puzzles GROUP BY difficulty ORDER BY min(id)',
  );
  console.log('Bulmacalar:', rows.map((r) => `${r.difficulty} ${r.n}`).join(', '));
} finally {
  await client.end();
}
