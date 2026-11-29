import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseGrid } from '../src/core/grid';
import { frameAt, movesUntil, type ReplayMove } from '../src/core/replay';

const PUZZLE = parseGrid('530070000600195000098000060800060003400803001700020006060000280000419005000080079');

const MOVES: ReplayMove[] = [
  { cell: 2, value: 4, isNote: true, byHint: false, atMs: 1000 },
  { cell: 2, value: 4, isNote: false, byHint: false, atMs: 2000 },
  { cell: 3, value: 6, isNote: false, byHint: true, atMs: 3000 },
  { cell: 3, value: 7, isNote: false, byHint: false, atMs: 3000 }, // aynı an
  { cell: 5, value: 8, isNote: false, byHint: true, atMs: 4000 },
];

test('movesUntil: atMs ≤ t olan hamle sayısı', () => {
  assert.equal(movesUntil(MOVES, 0), 0);
  assert.equal(movesUntil(MOVES, 999), 0);
  assert.equal(movesUntil(MOVES, 1000), 1);
  assert.equal(movesUntil(MOVES, 3000), 4);
  assert.equal(movesUntil(MOVES, 1e9), 5);
  assert.equal(movesUntil([], 5), 0);
});

test('frameAt: tahta, son hücre, hint işareti; geri sarma tutarlı', () => {
  let f = frameAt(PUZZLE, MOVES, 1500);
  assert.equal(f.board.values[2], 0);
  assert.ok(f.board.notes[2] & (1 << 4));
  assert.equal(f.lastCell, 2);

  f = frameAt(PUZZLE, MOVES, 2500);
  assert.equal(f.board.values[2], 4);
  assert.equal(f.board.notes[2], 0);

  f = frameAt(PUZZLE, MOVES, 4000);
  assert.equal(f.board.values[3], 7);
  assert.equal(f.hinted[3], false, 'hint hücresinin üzerine yazıldı → işaret kalkar');
  assert.equal(f.hinted[5], true);
  assert.equal(f.lastCell, 5);
  assert.equal(f.applied, 5);

  // geri sar: önceki an aynı sonucu verir
  assert.deepEqual(frameAt(PUZZLE, MOVES, 1500).board.values, frameAt(PUZZLE, MOVES.slice(0, 1), 1e9).board.values);
  assert.equal(frameAt(PUZZLE, MOVES, 0).lastCell, null);
});

test('frameAt: çözüm verilirse yanlış rakamlar işaretlenir, düzeltilince kalkar', () => {
  const SOLUTION = parseGrid('534678912672195348198342567859761423426853791713924856961537284287419635345286179');
  const moves: ReplayMove[] = [
    { cell: 2, value: 9, isNote: false, byHint: false, atMs: 1000 }, // yanlış (doğrusu 4)
    { cell: 3, value: 6, isNote: false, byHint: false, atMs: 2000 }, // doğru
    { cell: 2, value: 4, isNote: false, byHint: false, atMs: 3000 }, // düzeltildi
  ];
  let f = frameAt(PUZZLE, moves, 2500, SOLUTION);
  assert.equal(f.wrong[2], true);
  assert.equal(f.wrong[3], false);
  assert.equal(f.wrong[0], false, 'verilen hücre asla yanlış değil');
  assert.equal(f.wrong[1], false, 'verilen hücre');
  f = frameAt(PUZZLE, moves, 3000, SOLUTION);
  assert.equal(f.wrong.some(Boolean), false);
  assert.equal(frameAt(PUZZLE, moves, 2500).wrong.some(Boolean), false, 'çözüm verilmezse işaret yok');
});
