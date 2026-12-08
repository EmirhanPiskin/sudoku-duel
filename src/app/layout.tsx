import type { Metadata, Viewport } from 'next';
import { Nunito } from 'next/font/google';
import { cookies } from 'next/headers';
import { DEFAULT_THEME, THEME_COOKIE, isTheme, type Theme } from '@/core/theme';
import { getCurrentUser } from '@/server/auth';
import { SwRegister } from './components/sw-register';
import { splashStartupImages } from './splash/devices';
import './globals.css';

// Yuvarlak hatlı, Türkçe karakterleri tam, tabular rakamlı (tnum) — saat/süre sütunları kaymasın.
// next/font build sırasında indirir ve kendi sunucumuzdan verir (çalışırken Google'a istek gitmez).
const nunito = Nunito({ subsets: ['latin', 'latin-ext'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: 'Sudoku Düello',
  description: 'Aynı sudokular, kim daha hızlı?',
  appleWebApp: {
    capable: true,
    title: 'Sudoku Düello',
    statusBarStyle: 'default',
    startupImage: splashStartupImages, // ana ekrandan açılırken beyaz ekran yerine logo
  },
};

/** Tema: oturum varsa kullanıcının tercihi (DB), yoksa bu cihazda son kullanılan (çerez), o da yoksa varsayılan (gül). */
async function currentTheme(): Promise<Theme> {
  const user = await getCurrentUser(); // cache'li — sayfadaki requireUser ile aynı sorgu
  if (user) return user.theme;
  const c = (await cookies()).get(THEME_COOKIE)?.value;
  return isTheme(c) ? c : DEFAULT_THEME;
}

// Tarayıcı / iPhone durum çubuğu rengi = sayfa zemini (globals.css'teki --bg ile aynı)
const BAR: Record<Theme, { light: string; dark: string }> = {
  classic: { light: '#f6f4ef', dark: '#16171a' },
  rose: { light: '#f8efee', dark: '#1e1719' },
};

export async function generateViewport(): Promise<Viewport> {
  const bar = BAR[await currentTheme()];
  return {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover', // env(safe-area-inset-*) değerleri gelsin (iPhone çentik / ev çizgisi)
    themeColor: [
      { media: '(prefers-color-scheme: light)', color: bar.light },
      { media: '(prefers-color-scheme: dark)', color: bar.dark },
    ],
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = await currentTheme();
  return (
    <html lang="tr" className={nunito.variable} data-theme={theme}>
      <body>
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
