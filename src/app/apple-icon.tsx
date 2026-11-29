import { ImageResponse } from 'next/og';
import { IconArt } from './icon-art';

// iPhone ana ekran ikonu (Ana Ekrana Ekle) — Apple 180×180 PNG bekler, saydamlık olmamalı
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(<IconArt size={180} />, size);
}
