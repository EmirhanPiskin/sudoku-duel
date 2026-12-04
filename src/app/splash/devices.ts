/**
 * iPhone açılış ekranı (apple-touch-startup-image) boyutları — iOS yalnızca ekranla BİREBİR eşleşen resmi kullanır,
 * eşleşme yoksa beyaz ekran gösterir. CSS piksel × ölçek, dikey. Yeni model çıkarsa buraya bir satır.
 */
export const SPLASH_DEVICES = {
  'iphone-16-pro-max': { w: 440, h: 956, r: 3 },
  'iphone-16-pro': { w: 402, h: 874, r: 3 },
  'iphone-15-pro-max': { w: 430, h: 932, r: 3 }, // 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
  'iphone-15': { w: 393, h: 852, r: 3 }, // 14 Pro, 15, 15 Pro, 16
  'iphone-14-plus': { w: 428, h: 926, r: 3 }, // 12/13 Pro Max, 14 Plus
  'iphone-14': { w: 390, h: 844, r: 3 }, // 12, 12 Pro, 13, 13 Pro, 14, 16e
  'iphone-13-mini': { w: 375, h: 812, r: 3 }, // X, XS, 11 Pro, 12 mini, 13 mini
  'iphone-11-pro-max': { w: 414, h: 896, r: 3 }, // XS Max, 11 Pro Max
  'iphone-11': { w: 414, h: 896, r: 2 }, // XR, 11
  'iphone-8-plus': { w: 414, h: 736, r: 3 },
  'iphone-se': { w: 375, h: 667, r: 2 }, // SE 2/3, 8
} as const;

export type SplashDevice = keyof typeof SPLASH_DEVICES;

export const splashStartupImages = Object.entries(SPLASH_DEVICES).map(([name, d]) => ({
  url: `/splash/${name}`,
  media: `(device-width: ${d.w}px) and (device-height: ${d.h}px) and (-webkit-device-pixel-ratio: ${d.r}) and (orientation: portrait)`,
}));
