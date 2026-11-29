import { ImageResponse } from 'next/og';
import { IconArt } from './icon-art';

// /icon/32 (sekme), /icon/192 ve /icon/512 (manifest — Android ana ekran)
const SIZES = [32, 192, 512];

export function generateImageMetadata() {
  return SIZES.map((s) => ({ id: String(s), size: { width: s, height: s }, contentType: 'image/png' }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const s = Number(await id);
  return new ImageResponse(<IconArt size={s} />, { width: s, height: s });
}
