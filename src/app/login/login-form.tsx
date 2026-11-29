'use client';

import { useActionState } from 'react';
import { loginAction, type LoginState } from '../actions';

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="card stack">
      <div>
        <label htmlFor="username">Kullanıcı adı</label>
        <input id="username" name="username" autoComplete="username" autoCapitalize="none" required />
      </div>
      <div>
        <label htmlFor="password">Şifre</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button type="submit" disabled={pending} style={{ width: '100%' }}>
        {pending ? 'Giriş yapılıyor…' : 'Giriş yap'}
      </button>
    </form>
  );
}
