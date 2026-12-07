'use server';

import { redirect } from 'next/navigation';
import { isTheme } from '@/core/theme';
import { login, logout, rememberTheme, requireUser } from '@/server/auth';
import { query } from '@/server/db';

export interface LoginState {
  error?: string;
}

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const username = String(form.get('username') ?? '');
  const password = String(form.get('password') ?? '');
  if (!username || !password) return { error: 'Kullanıcı adı ve şifre gerekli.' };
  if (!(await login(username, password))) return { error: 'Kullanıcı adı ya da şifre yanlış.' };
  redirect('/');
}

export async function logoutAction(): Promise<void> {
  await logout();
  redirect('/login');
}

/** Görünüm temasını değiştir (kütüphanedeki tema düğmesi). Sayfa yenilenince <html data-theme> güncellenir. */
export async function setThemeAction(theme: string): Promise<void> {
  if (!isTheme(theme)) return;
  const user = await requireUser();
  await query('UPDATE users SET theme = $2 WHERE id = $1', [user.id, theme]);
  await rememberTheme(theme);
}
