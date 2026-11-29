/**
 * Hızlı backtracking çözücü (bit maskeleri + MRV).
 *
 * Bu çözücü "insan gibi" çözmez; görevi:
 *   1) Bir bulmacanın kaç çözümü olduğunu saymak (tek çözüm kontrolü)
 *   2) Boş ızgarayı rastgele doldurmak (jeneratörün ilk adımı)
 *
 * Zorluk ölçümü için ayrı bir "teknik bazlı" çözücü yazacağız.
 *
 * Bit maskesi: bit (d-1) set ise d rakamı o satır/sütun/kutuda KULLANILMIŞ.
 */
import { CELLS, Grid, boxOf, colOf, rowOf } from './grid';
import { Rng, shuffle } from './rng';

const ALL = 0x1ff; // 9 bit: 1..9

function popcount(x: number): number {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

const ROW = Array.from({ length: CELLS }, (_, i) => rowOf(i));
const COL = Array.from({ length: CELLS }, (_, i) => colOf(i));
const BOX = Array.from({ length: CELLS }, (_, i) => boxOf(i));

interface State {
  cells: Grid;
  rows: number[];
  cols: number[];
  boxes: number[];
}

/** Izgaradan kısıt maskelerini kurar. Verilen rakamlar çelişiyorsa null döner. */
function buildState(grid: Grid): State | null {
  const rows = new Array(9).fill(0);
  const cols = new Array(9).fill(0);
  const boxes = new Array(9).fill(0);
  for (let i = 0; i < CELLS; i++) {
    const v = grid[i];
    if (v === 0) continue;
    const bit = 1 << (v - 1);
    if ((rows[ROW[i]] | cols[COL[i]] | boxes[BOX[i]]) & bit) return null;
    rows[ROW[i]] |= bit;
    cols[COL[i]] |= bit;
    boxes[BOX[i]] |= bit;
  }
  return { cells: grid.slice(), rows, cols, boxes };
}

/**
 * En az adayı olan boş hücreyi seçer (MRV — Minimum Remaining Values).
 * Dönüş: { index, mask } ; boş hücre yoksa index = -1 ; aday kalmayan hücre varsa mask = 0.
 */
function pickCell(s: State): { index: number; mask: number } {
  let best = -1;
  let bestMask = 0;
  let bestCount = 10;
  for (let i = 0; i < CELLS; i++) {
    if (s.cells[i] !== 0) continue;
    const mask = ALL & ~(s.rows[ROW[i]] | s.cols[COL[i]] | s.boxes[BOX[i]]);
    const count = popcount(mask);
    if (count < bestCount) {
      best = i;
      bestMask = mask;
      bestCount = count;
      if (count <= 1) break; // daha iyisi olamaz
    }
  }
  return { index: best, mask: bestMask };
}

function place(s: State, i: number, d: number) {
  const bit = 1 << (d - 1);
  s.cells[i] = d;
  s.rows[ROW[i]] |= bit;
  s.cols[COL[i]] |= bit;
  s.boxes[BOX[i]] |= bit;
}

function unplace(s: State, i: number, d: number) {
  const bit = ~(1 << (d - 1));
  s.cells[i] = 0;
  s.rows[ROW[i]] &= bit;
  s.cols[COL[i]] &= bit;
  s.boxes[BOX[i]] &= bit;
}

/**
 * Bulmacanın çözüm sayısını `limit`e kadar sayar.
 * Tek çözüm kontrolü için limit = 2 yeterli: 2'yi bulduğu anda durur.
 */
export function countSolutions(grid: Grid, limit = 2): number {
  const s = buildState(grid);
  if (!s) return 0;
  let found = 0;

  const search = (): void => {
    const { index, mask } = pickCell(s);
    if (index === -1) {
      found++;
      return;
    }
    let m = mask;
    while (m && found < limit) {
      const bit = m & -m;
      m ^= bit;
      const d = 31 - Math.clz32(bit) + 1;
      place(s, index, d);
      search();
      unplace(s, index, d);
    }
  };

  search();
  return found;
}

export const hasUniqueSolution = (grid: Grid) => countSolutions(grid, 2) === 1;

/** Bulmacayı çözer; çözüm yoksa null. (Birden fazla varsa ilk bulunanı döner.) */
export function solve(grid: Grid): Grid | null {
  const s = buildState(grid);
  if (!s) return null;
  const search = (): boolean => {
    const { index, mask } = pickCell(s);
    if (index === -1) return true;
    let m = mask;
    while (m) {
      const bit = m & -m;
      m ^= bit;
      const d = 31 - Math.clz32(bit) + 1;
      place(s, index, d);
      if (search()) return true;
      unplace(s, index, d);
    }
    return false;
  };
  return search() ? s.cells : null;
}

/** Adayları rastgele sırayla deneyerek boş ızgarayı tamamen doldurur. */
export function fillRandom(rng: Rng): Grid {
  const s = buildState(new Array(CELLS).fill(0))!;
  const search = (): boolean => {
    const { index, mask } = pickCell(s);
    if (index === -1) return true;
    const digits: number[] = [];
    for (let d = 1; d <= 9; d++) if (mask & (1 << (d - 1))) digits.push(d);
    for (const d of shuffle(digits, rng)) {
      place(s, index, d);
      if (search()) return true;
      unplace(s, index, d);
    }
    return false;
  };
  if (!search()) throw new Error('Boş ızgara doldurulamadı (olmamalı)');
  return s.cells;
}
