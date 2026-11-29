/**
 * Tohumlu (seeded) rastgele sayı üreteci — mulberry32.
 * Aynı seed her zaman aynı bulmacayı üretir; böylece seed'i saklayıp
 * bir bulmacayı yeniden üretebilir, testleri deterministik yapabiliriz.
 */
export type Rng = () => number; // [0, 1)

export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates karıştırma (diziyi yerinde karıştırır ve döndürür). */
export function shuffle<T>(arr: T[], rng: Rng): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
