/**
 * Kullanıcı ekler ya da var olanın şifresini/görünen adını günceller.
 *
 * Çalıştırma:
 *   npm run user:create -- <kullanici_adi> "<Görünen Ad>"
 * Şifre komut satırından değil, SUDOKU_PASSWORD ortam değişkeninden ya da stdin'den okunur
 * (kabuk geçmişine düşmesin diye).
 */
import './lib/env';
import { createInterface } from 'node:readline/promises';
import { Client } from 'pg';
import { hashPassword } from '../src/server/password';

const [usernameArg, displayName] = process.argv.slice(2);
if (!usernameArg || !displayName) {
  console.error('Kullanım: npm run user:create -- <kullanici_adi> "<Görünen Ad>"');
  process.exit(1);
}
const username = usernameArg.toLowerCase();
if (!/^[a-z0-9_]{3,24}$/.test(username)) {
  console.error('Kullanıcı adı 3–24 karakter olmalı: a-z, 0-9, _');
  process.exit(1);
}

let password = process.env.SUDOKU_PASSWORD;
if (!password) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  password = await rl.question('Şifre: ');
  rl.close();
}
if (password.length < 6) {
  console.error('Şifre en az 6 karakter olmalı');
  process.exit(1);
}

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const { rows } = await client.query<{ id: string; inserted: boolean }>(
    `INSERT INTO users (username, display_name, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (username) DO UPDATE SET display_name = EXCLUDED.display_name, password_hash = EXCLUDED.password_hash
     RETURNING id, (xmax = 0) AS inserted`,
    [username, displayName, await hashPassword(password)],
  );
  const r = rows[0];
  console.log(`${r.inserted ? 'Eklendi' : 'Güncellendi'}: ${username} (id ${r.id})`);
  if (!r.inserted) await client.query('DELETE FROM sessions WHERE user_id = $1', [r.id]); // şifre değişti → oturumları kapat
} finally {
  await client.end();
}
