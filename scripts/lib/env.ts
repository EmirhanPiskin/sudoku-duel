/**
 * Betikler için ortam değişkenleri: Next.js'in kullandığı .env.local'i okur.
 * (Next.js kendisi yükler; tsx ile çalışan betikler yüklemez.)
 * Ortamda zaten tanımlı olan değişkenler EZİLMEZ — canlı veritabanında çalıştırmak için:
 *   PowerShell:  $env:DATABASE_URL_UNPOOLED="postgres://..."; npm run db:migrate
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';

for (const name of ['.env.local', '.env']) {
  const file = join(import.meta.dirname, '..', '..', name);
  if (existsSync(file)) process.loadEnvFile(file);
}

// Neon/Vercel: DATABASE_URL havuzlu (PgBouncer, transaction modu) bağlantıdır; migration'daki advisory lock
// ve uzun transaction'lar doğrudan bağlantı ister. Varsa betikler doğrudan bağlantıyı kullanır.
if (process.env.DATABASE_URL_UNPOOLED) process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED;

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL tanımlı değil. .env.example → .env.local kopyalayıp doldurun.');
  process.exit(1);
}

// Hangi veritabanına bağlanıldığı görünsün (şifresiz) — canlıyı yerelle karıştırmamak için
const target = new URL(process.env.DATABASE_URL);
console.error(`→ ${target.hostname}/${target.pathname.slice(1)}`);
