/**
 * Basit SQL migration çalıştırıcı.
 *
 * db/migrations/NNN_ad.sql dosyalarını ada göre sırayla, her birini kendi transaction'ında uygular.
 * Uygulananlar schema_migrations'a SHA-256 ile yazılır; uygulanmış bir dosya sonradan
 * değiştirilirse hata verir (değişiklik = yeni migration dosyası).
 * Advisory lock: iki çalıştırıcı aynı anda koşarsa ikincisi bekler.
 *
 * Çalıştırma: npm run db:migrate
 */
import './lib/env';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from 'pg';

const DIR = join(import.meta.dirname, '..', 'db', 'migrations');
const LOCK_KEY = 727_001; // keyfi ama sabit

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

try {
  await client.query('SELECT pg_advisory_lock($1)', [LOCK_KEY]);
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version     TEXT PRIMARY KEY,
      checksum    TEXT NOT NULL,
      applied_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);

  const applied = new Map(
    (await client.query<{ version: string; checksum: string }>('SELECT version, checksum FROM schema_migrations')).rows.map(
      (r) => [r.version, r.checksum],
    ),
  );

  const files = readdirSync(DIR).filter((f) => /^\d+_.+\.sql$/.test(f)).sort();
  let count = 0;
  for (const file of files) {
    const sql = readFileSync(join(DIR, file), 'utf8');
    // Satır sonları normalize: Windows'ta CRLF'e dönen dosya "değiştirilmiş" sayılmasın
    const checksum = createHash('sha256').update(sql.replace(/\r\n/g, '\n')).digest('hex');
    const prev = applied.get(file);
    if (prev) {
      if (prev !== checksum) throw new Error(`${file} uygulandıktan sonra değiştirilmiş — yeni bir migration ekleyin`);
      continue;
    }
    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (version, checksum) VALUES ($1, $2)', [file, checksum]);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw new Error(`${file} başarısız: ${(err as Error).message}`);
    }
    console.log(`✓ ${file}`);
    count++;
  }
  console.log(count ? `${count} migration uygulandı.` : 'Şema güncel.');
} finally {
  await client.end(); // bağlantı kapanınca advisory lock da bırakılır
}
