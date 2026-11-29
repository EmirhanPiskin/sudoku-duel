/**
 * İlerleme zaman çizelgesi: bir denemede zamana göre dolu hücre sayısı (ghost modu).
 *
 * "Dolu" = verilmemiş ve içinde rakam olan hücre — doğru olup olmadığına bakılmaz.
 * (Doğru hücre sayısı kendi çubuğumda gösterilse hata göstergesi olurdu; karşılaştırma adil olsun
 * diye ghost da aynı ölçüyü kullanır.)
 */
import { applyMove, createBoard, type Move } from './board';
import type { Grid } from './grid';

export interface TimedMove extends Move {
  atMs: number; // ekrandaki süre: aktif süre + o ana kadarki hint cezası
}

/** [süre ms, dolu hücre]; süre artan, ilk nokta [0, 0]. Yalnızca sayının değiştiği anlar. */
export type ProgressPoint = [number, number];

export function progressTimeline(givens: Grid, moves: TimedMove[]): ProgressPoint[] {
  const b = createBoard(givens);
  let filled = 0;
  const points: ProgressPoint[] = [[0, 0]];
  for (const m of moves) {
    const before = b.values[m.cell] !== 0;
    applyMove(b, m);
    const after = b.values[m.cell] !== 0;
    if (before === after) continue;
    filled += after ? 1 : -1;
    const last = points[points.length - 1];
    if (last[0] === m.atMs) last[1] = filled; // aynı anda birden çok hamle → tek nokta
    else points.push([m.atMs, filled]);
  }
  return points;
}

/** `ms` anındaki dolu hücre sayısı. */
export function progressAt(points: ProgressPoint[], ms: number): number {
  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (points[mid][0] <= ms) lo = mid;
    else hi = mid - 1;
  }
  return points[lo][1];
}

/** İlk kez en az `filled` hücreye ulaşılan an; hiç ulaşılmadıysa null. */
export function timeToReach(points: ProgressPoint[], filled: number): number | null {
  for (const [ms, f] of points) if (f >= filled) return ms;
  return null;
}
