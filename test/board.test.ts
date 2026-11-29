import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyMove,
  cloneBoard,
  createBoard,
  hasNote,
  isFull,
  isValidMove,
  movesToRestore,
  peerNoteClears,
  replay,
} from '../src/core/board';
import { parseGrid } from '../src/core/grid';

const PUZZLE = parseGrid('530070000600195000098000060800060003400803001700020006060000280000419005000080079');
const SOLUTION = parseGrid('534678912672195348198342567859761423426853791713924856961537284287419635345286179');

test('verilen hücreler değiştirilemez, not alınamaz', () => {
  const b = createBoard(PUZZLE);
  assert.equal(isValidMove(b, { cell: 0, value: 1, isNote: false }), false);
  assert.equal(isValidMove(b, { cell: 0, value: 1, isNote: true }), false);
  assert.throws(() => applyMove(b, { cell: 0, value: 0, isNote: false }));
});

test('sınır dışı ve geçersiz hamleler', () => {
  const b = createBoard(PUZZLE);
  for (const m of [
    { cell: -1, value: 1, isNote: false },
    { cell: 81, value: 1, isNote: false },
    { cell: 2, value: 10, isNote: false },
    { cell: 2, value: 1.5, isNote: false },
    { cell: 2, value: 0, isNote: true }, // notta 0 yok
  ]) {
    assert.equal(isValidMove(b, m), false, JSON.stringify(m));
  }
});

test('not aç/kapa; rakam yazınca hücrenin notları silinir; dolu hücreye not alınmaz', () => {
  const b = createBoard(PUZZLE);
  applyMove(b, { cell: 2, value: 4, isNote: true });
  applyMove(b, { cell: 2, value: 1, isNote: true });
  assert.ok(hasNote(b, 2, 4) && hasNote(b, 2, 1));
  applyMove(b, { cell: 2, value: 1, isNote: true });
  assert.ok(!hasNote(b, 2, 1));
  applyMove(b, { cell: 2, value: 4, isNote: false });
  assert.equal(b.values[2], 4);
  assert.equal(b.notes[2], 0);
  assert.equal(isValidMove(b, { cell: 2, value: 3, isNote: true }), false);
  applyMove(b, { cell: 2, value: 0, isNote: false });
  assert.equal(b.values[2], 0);
});

test('replay hamleleri sırayla uygular; tüm boşlar dolunca isFull', () => {
  const moves = PUZZLE.flatMap((v, i) => (v === 0 ? [{ cell: i, value: SOLUTION[i], isNote: false }] : []));
  const b = replay(PUZZLE, moves);
  assert.deepEqual(b.values, SOLUTION);
  assert.ok(isFull(b));
  assert.ok(!isFull(replay(PUZZLE, moves.slice(1))));
});

test('movesToRestore hücreyi önceki hâline döndürür', () => {
  const cases: { setup: { value: number; isNote: boolean }[]; then: { value: number; isNote: boolean }[] }[] = [
    // notlu boş hücre → rakam yazıldı → geri al: notlar geri gelmeli
    { setup: [{ value: 1, isNote: true }, { value: 4, isNote: true }], then: [{ value: 4, isNote: false }] },
    // rakam → başka rakam → geri al
    { setup: [{ value: 2, isNote: false }], then: [{ value: 7, isNote: false }] },
    // rakam → silindi → geri al
    { setup: [{ value: 2, isNote: false }], then: [{ value: 0, isNote: false }] },
    // notlar → not değişti → geri al
    { setup: [{ value: 3, isNote: true }], then: [{ value: 3, isNote: true }, { value: 8, isNote: true }] },
  ];
  for (const c of cases) {
    const b = createBoard(PUZZLE);
    for (const m of c.setup) applyMove(b, { cell: 2, ...m });
    const before = { value: b.values[2], notes: b.notes[2] };
    for (const m of c.then) applyMove(b, { cell: 2, ...m });
    for (const m of movesToRestore(b, 2, before)) applyMove(b, m);
    assert.deepEqual({ value: b.values[2], notes: b.notes[2] }, before, JSON.stringify(c));
  }
  assert.deepEqual(movesToRestore(createBoard(PUZZLE), 2, { value: 0, notes: 0 }), []);
});

test('peerNoteClears yalnızca komşulardaki o adayı kapatır', () => {
  const b = createBoard(PUZZLE);
  applyMove(b, { cell: 3, value: 6, isNote: true }); // aynı satır (0)
  applyMove(b, { cell: 18, value: 6, isNote: true }); // aynı kutu
  applyMove(b, { cell: 18, value: 2, isNote: true }); // başka aday, dokunulmamalı
  applyMove(b, { cell: 78, value: 6, isNote: true }); // komşu değil
  const clears = peerNoteClears(b, 2, 6);
  assert.deepEqual(clears.map((m) => m.cell).sort((x, y) => x - y), [3, 18]);
  const after = cloneBoard(b);
  for (const m of clears) applyMove(after, m);
  assert.ok(!hasNote(after, 3, 6) && !hasNote(after, 18, 6) && hasNote(after, 18, 2) && hasNote(after, 78, 6));
});
