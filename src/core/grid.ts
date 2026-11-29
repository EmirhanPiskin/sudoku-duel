/**
 * Temel ızgara tipleri ve yardımcılar.
 *
 * Izgara 81 elemanlı düz bir dizi: index = row * 9 + col.
 * 0 = boş hücre, 1..9 = rakam.
 */

export type Grid = number[]; // uzunluk 81

export const SIZE = 9;
export const CELLS = 81;

export const rowOf = (i: number) => Math.floor(i / 9);
export const colOf = (i: number) => i % 9;
export const boxOf = (i: number) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);

/** Her hücrenin 20 "komşusu" (aynı satır, sütun veya kutudaki diğer hücreler). */
export const PEERS: number[][] = Array.from({ length: CELLS }, (_, i) => {
  const peers = new Set<number>();
  for (let j = 0; j < CELLS; j++) {
    if (j !== i && (rowOf(j) === rowOf(i) || colOf(j) === colOf(i) || boxOf(j) === boxOf(i))) {
      peers.add(j);
    }
  }
  return [...peers];
});

/** "53..7...." veya "530070000" biçimindeki 81 karakterlik metni ızgaraya çevirir. */
export function parseGrid(s: string): Grid {
  const chars = s.replace(/\s+/g, '');
  if (chars.length !== CELLS) throw new Error(`Izgara 81 karakter olmalı, ${chars.length} geldi`);
  return [...chars].map((c) => {
    if (c === '.' || c === '0') return 0;
    const n = Number(c);
    if (!Number.isInteger(n) || n < 1 || n > 9) throw new Error(`Geçersiz karakter: ${c}`);
    return n;
  });
}

/** Izgarayı DB'de saklamak için 81 karakterlik metne çevirir (boş = '0'). */
export function serializeGrid(g: Grid): string {
  return g.join('');
}

/** Terminalde okunabilir çıktı. */
export function prettyGrid(g: Grid): string {
  const lines: string[] = [];
  for (let r = 0; r < 9; r++) {
    if (r % 3 === 0 && r > 0) lines.push('------+-------+------');
    const row: string[] = [];
    for (let c = 0; c < 9; c++) {
      if (c % 3 === 0 && c > 0) row.push('|');
      const v = g[r * 9 + c];
      row.push(v === 0 ? '.' : String(v));
    }
    lines.push(row.join(' '));
  }
  return lines.join('\n');
}

export const countGivens = (g: Grid) => g.filter((v) => v !== 0).length;

/**
 * Dolu ızgaranın sudoku kurallarına uyup uymadığını kontrol eder.
 * "Bitir" butonunda sunucu tarafı doğrulama için de kullanılabilir.
 */
export function isValidSolution(g: Grid): boolean {
  if (g.length !== CELLS) return false;
  for (let i = 0; i < CELLS; i++) {
    const v = g[i];
    if (v < 1 || v > 9) return false;
    for (const p of PEERS[i]) if (g[p] === v) return false;
  }
  return true;
}
