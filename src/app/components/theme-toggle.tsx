'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { THEME_LABEL_TR, type Theme } from '@/core/theme';
import { setThemeAction } from '@/app/actions';
import styles from './theme-toggle.module.css';

/** Klasik ↔ Günkurusu. Anında uygulanır (<html data-theme>), sonra sunucuya kaydedilir; refresh durum çubuğu rengini de günceller. */
export function ThemeToggle({ initial }: { initial: Theme }) {
  const [theme, setTheme] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  const next: Theme = theme === 'rose' ? 'classic' : 'rose';

  const toggle = () => {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    start(async () => {
      await setThemeAction(next);
      router.refresh();
    });
  };

  return (
    <button
      type="button"
      className={`ghost ${styles.toggle}`}
      onClick={toggle}
      disabled={pending}
      aria-label={`Temayı değiştir: ${THEME_LABEL_TR[next]}`}
      title={`Tema: ${THEME_LABEL_TR[theme]} — ${THEME_LABEL_TR[next]} için dokun`}
    >
      <span aria-hidden>{theme === 'rose' ? '🌸' : '🎨'}</span>
    </button>
  );
}
