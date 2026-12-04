import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/auth';
import { Brand } from '@/app/components/brand';
import { LoginForm } from './login-form';

export default async function LoginPage() {
  if (await getCurrentUser()) redirect('/');
  return (
    <main>
      <div className="stack" style={{ maxWidth: 360, margin: '12vh auto 0' }}>
        <div>
          <h1>
            <Brand size="lg" />
          </h1>
          <p className="muted" style={{ margin: '4px 0 0' }}>Aynı sudokular, kim daha hızlı?</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
