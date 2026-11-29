'use server';

import { redirect } from 'next/navigation';
import { login, logout } from '@/server/auth';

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
