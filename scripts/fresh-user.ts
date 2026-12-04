/**
 * Bir kullanıcıyı "hiç girmemiş" hâline döndürür — sürprizden önce Belinay'ın hesabında test yaptıysan.
 *
 * Çalıştırma:
 *   npm run user:fresh -- <kullanici_adi>
 *
 * SİLER:   denemeler (hamleler, olaylar ve o denemelerin ürettiği bildirimler dahil — CASCADE), göz ikonu açmaları,
 *          bildirim abonelikleri (test cihazına bildirim gitmesin), oturumlar (o hesapla açık girişler kapanır)
 * SIFIRLAR: gelen bildirimler okunmamış olur, hoş geldin ekranı tekrar gösterilir
 * KORUR:   kullanıcı, şifre, görünen ad, hoş geldin notu
 *
 * Önce ne silineceğini sayarak gösterir; onay için kullanıcı adını yazmak gerekir. Tek transaction.
 */
import './lib/env';
import { createInterface } from 'node:readline/promises';
import { Client } from 'pg';

const [usernameArg] = process.argv.slice(2);
if (!usernameArg) {
  console.error('Kullanım: npm run user:fresh -- <kullanici_adi>');
  process.exit(1);
}
const username = usernameArg.toLowerCase();

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const user = (await client.query<{ id: string; display_name: string }>('SELECT id, display_name FROM users WHERE username = $1', [username])).rows[0];
  if (!user) {
    console.error(`Kullanıcı yok: ${username}`);
    process.exit(1);
  }

  const { rows: [c] } = await client.query<Record<string, string>>(
    `SELECT
       (SELECT count(*) FROM attempts WHERE user_id = $1)                         AS attempts,
       (SELECT count(*) FROM attempts WHERE user_id = $1 AND status = 'solved')   AS solved,
       (SELECT count(*) FROM notifications n JOIN attempts a ON a.id = n.attempt_id
         WHERE a.user_id = $1)                                                    AS sent_notifications,
       (SELECT count(*) FROM puzzle_reveals WHERE user_id = $1)                   AS reveals,
       (SELECT count(*) FROM push_subscriptions WHERE user_id = $1)               AS push,
       (SELECT count(*) FROM sessions WHERE user_id = $1)                         AS sessions,
       (SELECT count(*) FROM notifications WHERE user_id = $1 AND read_at IS NOT NULL) AS read_notifications,
       (SELECT welcomed_at IS NOT NULL FROM users WHERE id = $1)                  AS welcomed`,
    [user.id],
  );

  console.log(`\n${user.display_name} (${username}) — şunlar yapılacak:`);
  console.log(`  ✗ ${c.attempts} deneme silinecek (${c.solved} çözülmüş) — hamleleri ve olaylarıyla`);
  console.log(`  ✗ bu denemelerin rakibe gönderdiği ${c.sent_notifications} bildirim silinecek`);
  console.log(`  ✗ ${c.reveals} göz ikonu açma, ${c.push} bildirim aboneliği, ${c.sessions} açık oturum silinecek`);
  console.log(`  ↺ ${c.read_notifications} okunmuş bildirim okunmamış yapılacak`);
  console.log(`  ↺ hoş geldin ekranı ${c.welcomed ? 'tekrar gösterilecek' : 'zaten gösterilmemiş'}`);
  console.log('  ✓ şifre, görünen ad ve hoş geldin notu KORUNUR\n');

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question(`Onaylamak için kullanıcı adını yaz (${username}): `)).trim().toLowerCase();
  rl.close();
  if (answer !== username) {
    console.log('Vazgeçildi — hiçbir şey değişmedi.');
    process.exit(0);
  }

  await client.query('BEGIN');
  await client.query('DELETE FROM attempts WHERE user_id = $1', [user.id]); // CASCADE: hamleler, olaylar, ürettiği bildirimler
  await client.query('DELETE FROM puzzle_reveals WHERE user_id = $1', [user.id]);
  await client.query('DELETE FROM push_subscriptions WHERE user_id = $1', [user.id]);
  await client.query('DELETE FROM sessions WHERE user_id = $1', [user.id]);
  await client.query('UPDATE notifications SET read_at = NULL WHERE user_id = $1', [user.id]);
  await client.query('UPDATE users SET welcomed_at = NULL WHERE id = $1', [user.id]);
  await client.query('COMMIT');
  console.log(`✓ ${username} sıfırlandı — ilk girişteki gibi.`);
} catch (e) {
  await client.query('ROLLBACK').catch(() => {});
  throw e;
} finally {
  await client.end();
}
