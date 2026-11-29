/** Düello sonuçları: iki kişinin de çözdüğü bir bulmaca = bir düello. */

export type DuelResult = 'win' | 'loss' | 'draw';

/** Sıralamadaki rank'ten (küçük = iyi) sonuç — kütüphane ve skor tablosu aynı kuralı kullanır. */
export function duelResult(myRank: number, rivalRank: number): DuelResult {
  return myRank < rivalRank ? 'win' : myRank > rivalRank ? 'loss' : 'draw';
}

/** Güncel seri: en yeniden geriye aynı sonucun kaç kez üst üste geldiği. Liste en yeniden eskiye sıralı. */
export function currentStreak(results: DuelResult[]): { result: DuelResult; length: number } | null {
  if (!results.length) return null;
  let n = 1;
  while (n < results.length && results[n] === results[0]) n++;
  return { result: results[0], length: n };
}
