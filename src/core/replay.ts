/**
 * Replay: zamanlı hamle listesinden herhangi bir andaki tahta.
 *
 * Kaydırıcıyla geri sarma da olduğu için her kare baştan kurulur (hamle sayısı birkaç yüz — ucuz).
 */
import { applyMove, createBoard, type Board } from './board';
import type { Grid } from './grid';
import type { TimedMove } from './progress';

export interface ReplayMove extends TimedMove {
  byHint: boolean;
}

export interface ReplayFrame {
  board: Board;
  hinted: boolean[]; // içindeki rakamı hint yazmış (sonradan üzerine yazılmadıysa)
  wrong: boolean[]; // çözümle uyuşmayan rakam (çözüm verilmediyse hep false)
  lastCell: number | null; // en son dokunulan hücre (vurgu için)
  applied: number; // uygulanan hamle sayısı
}

/** atMs ≤ t olan hamle sayısı (moves atMs'e göre sıralı). */
export function movesUntil(moves: TimedMove[], t: number): number {
  let lo = 0;
  let hi = moves.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (moves[mid].atMs <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * `solution` verilirse yanlış rakamlar işaretlenir. Replay yalnızca bulmacayı çözmüş kişiye açıldığı için
 * orada çözümü bilmek sorun değil; çözüm ekranında ise hata göstergesi yok (ürün kuralı).
 */
export function frameAt(givens: Grid, moves: ReplayMove[], t: number, solution?: Grid): ReplayFrame {
  const board = createBoard(givens);
  const hinted = new Array<boolean>(givens.length).fill(false);
  const n = movesUntil(moves, t);
  let lastCell: number | null = null;
  for (let i = 0; i < n; i++) {
    const m = moves[i];
    applyMove(board, m);
    if (!m.isNote) hinted[m.cell] = m.byHint && m.value !== 0;
    lastCell = m.cell;
  }
  const wrong = board.values.map((v, i) => !!solution && !board.givens[i] && v !== 0 && v !== solution[i]);
  return { board, hinted, wrong, lastCell, applied: n };
}
