import type { MetadataRoute } from 'next';

// PWA manifest. iPhone'da Web Push için uygulama Ana Ekrana Eklenmiş ve "standalone" açılmış olmalı.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Sudoku Düello',
    short_name: 'Düello',
    description: 'Aynı sudokular, kim daha hızlı?',
    lang: 'tr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f6f4ef',
    theme_color: '#2f5fd0',
    icons: [
      { src: '/icon/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon/512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
