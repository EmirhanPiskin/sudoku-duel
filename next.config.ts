import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // pg ve web-push yerel Node modülü gibi davranır; paketlenmeden sunucuda yüklensin
  serverExternalPackages: ['pg', 'web-push'],
  devIndicators: false,
  async headers() {
    return [
      {
        // Service worker hep tazesi alınsın (güncelleme hemen yayılsın)
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
        ],
      },
    ];
  },
};

export default nextConfig;
