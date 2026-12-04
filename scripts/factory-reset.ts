/**
 * "Fabrikadan yeni çıkmış" sistem: tüm oyun verisini siler — Belinay'la paylaşmadan önce test izlerini temizlemek için.
 *
 * Çalıştırma (seçenek DÜZ KELİME — PowerShell'de npm "--xxx"leri yutar):
 *   npm run db:factory-reset            # sayıları göster, "sifirla" yazınca uygula
 *   npm run db:factory-reset -- dene    # her şeyi uygula, sonucu göster, GERİ AL (hiçbir şey değişmez)
 *
 * SİLER:    tüm denemeler (+ hamleler, olaylar), tüm bildirimler, göz ikonu açmaları, bildirim abonelikleri,
 *           tüm oturumlar (herkes yeniden giriş yapar); kimlik sayaçları da sıfırlanır
 * SIFIRLAR: herkesin hoş geldin ekranı tekrar gösterilir
 * KORUR:    kullanıcılar, şifreler, görünen adlar, hoş geldin notu, 150 bulmaca, şema (schema_migrations)
 *
 * TRUNCATE listesi açık: CASCADE YOK — listede olmayan bir tablo bunlara bağlıysa Postgres hata verir ve
 * hiçbir şey silinmez (yeni tablo eklenince bilinçli karar verilsin diye).
 */
import './lib/env';
import { createInterface } from 'node:readline/promises';
import { Client } from 'pg';

const mode = (process.argv[2] ?? '').replace(/^-+/, '').toLowerCase();
if (mode && mode !== 'dene') {
  console.error('Kullanım: npm run db:factory-reset [-- dene]');
  process.exit(1);
}
const dryRun = mode === 'dene';

const GAME_TABLES = [
  'attempts',
  'attempt_moves',
  'attempt_events',
  'notifications',
  'puzzle_reveals',
  'push_subscriptions',
  'sessions',
] as const;

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

async function counts() {
  const { rows: [c] } = await client.query<Record<string, string>>(
    `SELECT
       (SELECT count(*) FROM users)                                  AS users,
       (SELECT count(*) FROM users WHERE welcome_note IS NOT NULL)   AS notes,
       (SELECT count(*) FROM users WHERE welcomed_at IS NOT NULL)    AS welcomed,
       (SELECT count(*) FROM puzzles)                                AS puzzles,
       (SELECT count(*) FROM attempts)                               AS attempts,
       (SELECT count(*) FROM attempts WHERE status = 'solved')       AS solved,
       (SELECT count(*) FROM attempt_moves)                          AS moves,
       (SELECT count(*) FROM notifications)                          AS notifications,
       (SELECT count(*) FROM puzzle_reveals)                         AS reveals,
       (SELECT count(*) FROM push_subscriptions)                     AS push,
       (SELECT count(*) FROM sessions)                               AS sessions`,
  );
  return c;
}

function print(c: Record<string, string>) {
  console.log(`  denemeler: ${c.attempts} (${c.solved} çözülmüş) · hamleler: ${c.moves} · bildirimler: ${c.notifications}`);
  console.log(`  göz açmaları: ${c.reveals} · bildirim abonelikleri: ${c.push} · oturumlar: ${c.sessions}`);
  console.log(`  hoş geldin görmüş kullanıcı: ${c.welcomed}`);
  console.log(`  KORUNAN → kullanıcı: ${c.users} · notu olan: ${c.notes} · bulmaca: ${c.puzzles}`);
}

try {
  console.log(dryRun ? '\nDENEME — sonunda geri alınacak, hiçbir şey değişmeyecek.\n' : '');
  console.log('Şu an:');
  print(await counts());

  if (!dryRun) {
    console.log('\nBu işlem GERİ ALINAMAZ. Bütün çözümler, süreler ve skorlar silinir; herkes yeniden giriş yapar.');
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const answer = (await rl.question('Onaylamak için "sifirla" yaz: ')).trim().toLowerCase();
    rl.close();
    if (answer !== 'sifirla') {
      console.log('Vazgeçildi — hiçbir şey değişmedi.');
      process.exit(0);
    }
  }

  await client.query('BEGIN');
  await client.query(`TRUNCATE ${GAME_TABLES.join(', ')} RESTART IDENTITY`);
  await client.query('UPDATE users SET welcomed_at = NULL');
  console.log('\nSonra:');
  print(await counts());
  if (dryRun) {
    await client.query('ROLLBACK');
    console.log('\n↺ Deneme bitti, geri alındı — veritabanı değişmedi. Gerçekten yapmak için: npm run db:factory-reset');
  } else {
    await client.query('COMMIT');
    console.log('\n✓ Sistem fabrika ayarlarında. Kullanıcılar, şifreler, not ve bulmacalar yerinde.');
  }
} catch (e) {
  await client.query('ROLLBACK').catch(() => {});
  throw e;
} finally {
  await client.end();
}
