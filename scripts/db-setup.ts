/**
 * Yerel geliştirme: sudoku rolünü ve sudoku_duel veritabanını oluşturur (db/setup-local.sql).
 * Şifreyi .env.local'deki DATABASE_URL'den alır; psql postgres süper kullanıcı şifresini kendisi sorar.
 *
 * Çalıştırma: npm run db:setup   (sonra: npm run db:migrate && npm run db:seed)
 */
import './lib/env';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const url = new URL(process.env.DATABASE_URL!);
const pw = decodeURIComponent(url.password);
if (!pw) throw new Error('DATABASE_URL içinde şifre yok');

// psql PATH'te değilse Windows kurulum dizininde en yeni sürümü ara
function findPsql(): string {
  const base = 'C:\\Program Files\\PostgreSQL';
  if (process.platform === 'win32' && existsSync(base)) {
    const versions = readdirSync(base).filter((v) => /^\d+$/.test(v)).sort((a, b) => Number(b) - Number(a));
    for (const v of versions) {
      const exe = join(base, v, 'bin', 'psql.exe');
      if (existsSync(exe)) return exe;
    }
  }
  return 'psql';
}

const superuser = process.argv[2] ?? 'postgres';
const res = spawnSync(
  findPsql(),
  ['-h', url.hostname, '-p', url.port || '5432', '-U', superuser, '-d', 'postgres',
   '-v', 'ON_ERROR_STOP=1', '-v', `pw=${pw}`, '-f', join(import.meta.dirname, '..', 'db', 'setup-local.sql')],
  { stdio: 'inherit' },
);
process.exit(res.status ?? 1);
