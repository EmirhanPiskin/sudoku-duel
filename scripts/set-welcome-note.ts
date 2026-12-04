/**
 * Hoş geldin ekranındaki kişisel notu yazar (ör. Emirhan'ın Belinay'a notu).
 *
 * Çalıştırma (eylem DÜZ KELİME — "--show" değil: Windows PowerShell'de npm, `--`'yı ve ardından gelen
 * "--xxx"leri kendi ayarı sanıp yutuyor, betiğe hiç ulaşmıyor):
 *   npm run user:note -- <kullanici_adi>                  # = show: notu ve hoş geldin durumunu göster (değiştirmez)
 *   npm run user:note -- <kullanici_adi> file not.txt     # notu UTF-8 dosyadan yaz (önerilen)
 *   npm run user:note -- <kullanici_adi> type             # notu klavyeden yaz (bitince Ctrl+Z + Enter / Ctrl+D)
 *   npm run user:note -- <kullanici_adi> clear            # notu sil
 *   npm run user:note -- <kullanici_adi> reset            # hoş geldin ekranını tekrar göster
 * "--file" gibi tireli yazımlar da kabul edilir (bash/cmd'de çalışır). Not argüman olarak alınmaz (kabuk geçmişi).
 */
import './lib/env';
import { readFileSync } from 'node:fs';
import { Client } from 'pg';

const MAX = 1000;
const ACTIONS = ['show', 'file', 'type', 'clear', 'reset'] as const;
const [usernameArg, actionArg = 'show', fileArg] = process.argv.slice(2);
const action = actionArg.replace(/^-+/, '').toLowerCase() as (typeof ACTIONS)[number];
if (!usernameArg || usernameArg.startsWith('-') || !ACTIONS.includes(action)) {
  console.error('Kullanım: npm run user:note -- <kullanici_adi> [show | file not.txt | type | clear | reset]');
  process.exit(1);
}
// Eski kod adları aşağıda "--xxx" ile karşılaştırıyor; tek yerde eşle
const flag = action === 'type' ? undefined : `--${action}`;
const username = usernameArg.toLowerCase();

const clean = (s: string) => s.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim();

async function readNote(): Promise<string> {
  if (flag === '--file') {
    if (!fileArg) throw new Error('Dosya yolu eksik: file not.txt');
    return clean(readFileSync(fileArg, 'utf8'));
  }
  console.log('Notu yaz (bitince yeni satırda Ctrl+Z ve Enter — Windows; Ctrl+D — Mac/Linux):');
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  return clean(Buffer.concat(chunks).toString('utf8'));
}

let note: string | null = null;
if (flag !== '--clear' && flag !== '--reset' && flag !== '--show') {
  note = await readNote();
  if (!note) {
    console.error('Boş not — vazgeçildi');
    process.exit(1);
  }
  if (note.length > MAX) {
    console.error(`Not en fazla ${MAX} karakter olabilir (${note.length})`);
    process.exit(1);
  }
}

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
if (flag === '--show') {
  // Yalnızca okur: hangi veritabanı (ilk satırdaki → host), not var mı, hoş geldin görüldü mü
  const { rows } = await client.query<{ display_name: string; welcome_note: string | null; welcomed_at: Date | null }>(
    'SELECT display_name, welcome_note, welcomed_at FROM users WHERE username = $1',
    [username],
  );
  await client.end();
  const u = rows[0];
  if (!u) {
    console.error(`Kullanıcı yok: ${username} (yanlış veritabanına mı bağlandın? ilk satırdaki adrese bak)`);
    process.exit(1);
  }
  console.log(`${u.display_name} (${username})`);
  console.log(`  hoş geldin ekranı: ${u.welcomed_at ? `GÖRÜLDÜ (${u.welcomed_at.toLocaleString('tr-TR')}) — tekrar göstermek için: reset` : 'henüz görülmedi ✓'}`);
  console.log(u.welcome_note ? `  not (${u.welcome_note.length} karakter):\n---\n${u.welcome_note}\n---` : '  not: YOK');
  process.exit(0);
}
try {
  const { rowCount } =
    flag === '--reset'
      ? await client.query('UPDATE users SET welcomed_at = NULL WHERE username = $1', [username])
      : await client.query('UPDATE users SET welcome_note = $2 WHERE username = $1', [username, note]);
  if (!rowCount) {
    console.error(`Kullanıcı yok: ${username}`);
    process.exit(1);
  }
  if (flag === '--reset') console.log(`${username}: hoş geldin ekranı bir sonraki girişte tekrar gösterilecek`);
  else if (flag === '--clear') console.log(`${username}: not silindi`);
  else console.log(`${username}: not kaydedildi (${note!.length} karakter)\n--- Türkçe harfler doğru mu? ---\n${note}\n---`);
} finally {
  await client.end();
}
