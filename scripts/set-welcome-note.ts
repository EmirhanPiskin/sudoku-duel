/**
 * Hoş geldin ekranındaki kişisel notu yazar (ör. Emirhan'ın Belinay'a notu).
 *
 * Çalıştırma:
 *   npm run user:note -- <kullanici_adi> --file not.txt   # ÖNERİLEN: UTF-8 dosyadan (Windows konsolu Türkçe harfleri bozabilir)
 *   npm run user:note -- <kullanici_adi>                  # stdin'den (bitince yeni satırda Ctrl+Z + Enter / Ctrl+D)
 *   npm run user:note -- <kullanici_adi> --clear          # notu sil
 *   npm run user:note -- <kullanici_adi> --reset          # hoş geldin ekranını bu kullanıcıya tekrar göster
 * Not komut satırı argümanı olarak alınmaz (kabuk geçmişine düşmesin).
 */
import './lib/env';
import { readFileSync } from 'node:fs';
import { Client } from 'pg';

const MAX = 1000;
const [usernameArg, flag, fileArg] = process.argv.slice(2);
if (!usernameArg || (flag && !['--file', '--clear', '--reset'].includes(flag))) {
  console.error('Kullanım: npm run user:note -- <kullanici_adi> [--file not.txt | --clear | --reset]');
  process.exit(1);
}
const username = usernameArg.toLowerCase();

const clean = (s: string) => s.replace(/^﻿/, '').replace(/\r\n/g, '\n').trim();

async function readNote(): Promise<string> {
  if (flag === '--file') {
    if (!fileArg) throw new Error('Dosya yolu eksik: --file not.txt');
    return clean(readFileSync(fileArg, 'utf8'));
  }
  console.log('Notu yaz (bitince yeni satırda Ctrl+Z ve Enter — Windows; Ctrl+D — Mac/Linux):');
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  return clean(Buffer.concat(chunks).toString('utf8'));
}

let note: string | null = null;
if (flag !== '--clear' && flag !== '--reset') {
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
