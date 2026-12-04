import { ImageResponse } from 'next/og';
import { IconArt } from '@/app/icon-art';
import { SPLASH_DEVICES, type SplashDevice } from '../devices';

// Build'de bir kez üretilir (statik): ikondaki mavi zemin tüm ekran, ortada 3×3 motif.
// IconArt, kendisine verilen "size"ın %60'ı kadar desen çizer ve zemini kaplar → desen ≈ ekran genişliğinin %27'si.
export const dynamic = 'force-static';

export function generateStaticParams() {
  return Object.keys(SPLASH_DEVICES).map((device) => ({ device }));
}

export async function GET(_req: Request, { params }: RouteContext<'/splash/[device]'>) {
  const { device } = await params;
  const d = SPLASH_DEVICES[device as SplashDevice];
  if (!d) return new Response('Not found', { status: 404 });
  const width = d.w * d.r;
  const height = d.h * d.r;
  return new ImageResponse(<IconArt size={Math.round(width * 0.45)} />, { width, height });
}
