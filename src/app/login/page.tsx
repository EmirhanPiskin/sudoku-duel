import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/auth';
import { BrandMark } from '@/app/components/brand';
import { LilyDecor } from '@/app/components/lilies';
import { LoginForm } from './login-form';
import styles from './login.module.css';

export default async function LoginPage() {
  if (await getCurrentUser()) redirect('/');
  return (
    <main className={styles.page}>
      <LilyDecor />
      <div className={styles.inner}>
        <header className={styles.hero}>
          <span className={styles.markWrap}>
            <BrandMark size={76} />
          </span>
          <h1 className={styles.title}>
            Sudoku <span className={styles.duel}>Düello</span>
          </h1>
          <p className={styles.tagline}>Aynı sudokular, kim daha hızlı?</p>
        </header>
        <LoginForm />
      </div>
    </main>
  );
}
