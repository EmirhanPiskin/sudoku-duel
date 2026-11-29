/**
 * Oyun tahtası: verilen rakamlar + oyuncunun yazdıkları + notlar (aday rakamlar).
 *
 * Tahtanın hâli hiçbir yerde ayrıca saklanmaz; hamle listesi baştan uygulanarak türetilir.
 * İstemci ve sunucu aynı kuralları kullanır — sunucu gelen hamleleri bu modülle doğrular,
 * replay/ghost da aynı fonksiyonla oynatılacak.
 *
 * Kurallar:
 *  - Verilen (givens) hücreler değiştirilemez, not alınamaz.
 *  - Rakam hamlesi (isNote=false): value 1..9 yazar, 0 siler. Her iki durumda o hücrenin notları temizlenir.
 *  - Not hamlesi (isNote=true): value 1..9 adayını aç/kapa; yalnızca boş hücrede geçerli.
 */
import { CELLS, PEERS, type Grid } from './grid';

export interface Move {
  cell: number;
  value: number;
  isNote: boolean;
}

export interface Board {
  givens: boolean[]; // true = başta verilen, değiştirilemez
  values: Grid; // 0 = boş
  notes: number[]; // bit maskesi: (1 << v) → v adayı açık
}

export function createBoard(givens: Grid): Board {
  return {
    givens: givens.map((v) => v !== 0),
    values: [...givens],
    notes: new Array(CELLS).fill(0),
  };
}

export function cloneBoard(b: Board): Board {
  return { givens: b.givens, values: [...b.values], notes: [...b.notes] };
}

/** Hamle bu tahtada geçerli mi? (Tahtayı değiştirmez.) */
export function isValidMove(b: Board, m: Move): boolean {
  if (!Number.isInteger(m.cell) || m.cell < 0 || m.cell >= CELLS) return false;
  if (!Number.isInteger(m.value) || m.value < 0 || m.value > 9) return false;
  if (b.givens[m.cell]) return false;
  if (m.isNote) return m.value !== 0 && b.values[m.cell] === 0;
  return true;
}

/** Hamleyi uygular (tahtayı yerinde değiştirir). Geçersizse hata atar. */
export function applyMove(b: Board, m: Move): void {
  if (!isValidMove(b, m)) throw new Error(`Geçersiz hamle: ${JSON.stringify(m)}`);
  if (m.isNote) {
    b.notes[m.cell] ^= 1 << m.value;
  } else {
    b.values[m.cell] = m.value;
    b.notes[m.cell] = 0;
  }
}

export function replay(givens: Grid, moves: Iterable<Move>): Board {
  const b = createBoard(givens);
  for (const m of moves) applyMove(b, m);
  return b;
}

export const isFull = (b: Board) => b.values.every((v) => v !== 0);

export const hasNote = (b: Board, cell: number, v: number) => (b.notes[cell] & (1 << v)) !== 0;

/**
 * Hücreyi `target` hâline (rakam + not maskesi) getiren hamle dizisi — geri al (undo) için.
 * Geri alma da sıradan hamle olarak kaydedilir; böylece replay geri almaları da gösterir.
 */
export function movesToRestore(b: Board, cell: number, target: { value: number; notes: number }): Move[] {
  const moves: Move[] = [];
  const cur = { value: b.values[cell], notes: b.notes[cell] };
  if (cur.value === target.value && cur.notes === target.notes) return moves;
  if (target.value !== 0) {
    moves.push({ cell, value: target.value, isNote: false });
    return moves;
  }
  // Hedef boş hücre (+ notlar): önce sil (notları da temizler), sonra notları tek tek aç
  let notes = cur.notes;
  if (cur.value !== 0) {
    moves.push({ cell, value: 0, isNote: false });
    notes = 0;
  }
  for (let v = 1; v <= 9; v++) {
    if (((notes ^ target.notes) & (1 << v)) !== 0) moves.push({ cell, value: v, isNote: true });
  }
  return moves;
}

/** Rakam yazılınca aynı satır/sütun/kutudaki o adayın notlarını kapatan hamleler (otomatik not temizliği). */
export function peerNoteClears(b: Board, cell: number, value: number): Move[] {
  if (value === 0) return [];
  return PEERS[cell].filter((p) => b.values[p] === 0 && hasNote(b, p, value)).map((p) => ({ cell: p, value, isNote: true }));
}
