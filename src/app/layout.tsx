import type { Metadata, Viewport } from 'next';
import { Nunito } from 'next/font/google';
import './globals.css';

// Yuvarlak hatlı, Türkçe karakterleri tam, tabular rakamlı (tnum) — saat/süre sütunları kaymasın.
// next/font build sırasında indirir ve kendi sunucumuzdan verir (çalışırken Google'a istek gitmez).
const nunito = Nunito({ subsets: ['latin', 'latin-ext'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: 'Sudoku Düello',
  description: 'Aynı sudokular, kim daha hızlı?',
  appleWebApp: { capable: true, title: 'Sudoku Düello', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover', // env(safe-area-inset-*) değerleri gelsin (iPhone çentik / ev çizgisi)
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f4ef' },
    { media: '(prefers-color-scheme: dark)', color: '#16171a' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={nunito.variable}>
      <body>{children}</body>
    </html>
  );
}
