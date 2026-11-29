import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/auth';
import { LoginForm } from './login-form';

export default async function LoginPage() {
  if (await getCurrentUser()) redirect('/');
  return (
    <main>
      <div className="stack" style={{ maxWidth: 360, margin: '12vh auto 0' }}>
        <div>
          <h1>Sudoku Düello</h1>
          <p className="muted" style={{ margin: 0 }}>Aynı sudokular, kim daha hızlı?</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
