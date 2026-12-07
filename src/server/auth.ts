/**
 * Oturum yönetimi: rastgele token httpOnly çerezde, SHA-256'sı sessions tablosunda.
 * Kayıt ekranı yok — kullanıcılar `npm run user:create` ile eklenir (şimdilik 2 kişi).
 */
import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { query, queryOne } from './db';
import { verifyPassword } from './password';
import { THEME_COOKIE, type Theme } from '@/core/theme';

export const SESSION_COOKIE = 'sd_session';
const SESSION_DAYS = 30;

export interface User {
  id: string; // BIGINT → node-postgres string döndürür
  username: string;
  displayName: string;
  welcomed: boolean; // hoş geldin ekranını gördü mü (007) — kütüphane ek sorgu yapmadan yönlendirsin
  theme: Theme; // görünüm (008) — kök layout <html data-theme> için
}

const sha256 = (token: string) => createHash('sha256').update(token).digest();

/** Kullanıcı adı/şifre doğruysa oturum açar ve çerezi yazar. */
export async function login(username: string, password: string): Promise<boolean> {
  const row = await queryOne<{ id: string; password_hash: string; theme: Theme }>(
    'SELECT id, password_hash, theme FROM users WHERE username = $1',
    [username.trim().toLowerCase()],
  );
  // Kullanıcı yoksa da bir doğrulama yap ki yanıt süresi kullanıcının varlığını sızdırmasın
  const ok = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !ok) return false;

  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [
    sha256(token),
    row.id,
    expiresAt,
  ]);
  // Süresi geçmiş oturumları fırsat buldukça temizle
  await query('DELETE FROM sessions WHERE user_id = $1 AND expires_at < now()', [row.id]);

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });
  await rememberTheme(row.theme);
  return true;
}

/** Giriş ekranı oturumsuz da son temayla açılsın diye (bkz. THEME_COOKIE). */
export async function rememberTheme(theme: Theme): Promise<void> {
  (await cookies()).set(THEME_COOKIE, theme, { sameSite: 'lax', path: '/', maxAge: 365 * 86_400 });
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await query('DELETE FROM sessions WHERE token_hash = $1', [sha256(token)]);
  jar.delete(SESSION_COOKIE);
}

// cache: aynı istekte layout + sayfa ikisi de çağırıyor → tek sorgu
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = await queryOne<{ id: string; username: string; display_name: string; welcomed: boolean; theme: Theme }>(
    `SELECT u.id, u.username, u.display_name, u.welcomed_at IS NOT NULL AS welcomed, u.theme
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)],
  );
  return row && { id: row.id, username: row.username, displayName: row.display_name, welcomed: row.welcomed, theme: row.theme };
});

/** Sayfalarda: oturum yoksa /login'e yönlendirir. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}

// Biçimi geçerli sahte özet: aynı scrypt maliyetini ödetir, hiçbir şifreyle eşleşmez
const DUMMY_HASH =
  'scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
