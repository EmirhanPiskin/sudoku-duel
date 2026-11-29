import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseGrid } from '../src/core/grid';
import { progressAt, progressTimeline, timeToReach, type TimedMove } from '../src/core/progress';

const PUZZLE = parseGrid('530070000600195000098000060800060003400803001700020006060000280000419005000080079');

test('notlar ilerleme sayılmaz; yazma/silme/üzerine yazma doğru sayılır', () => {
  const moves: TimedMove[] = [
    { cell: 2, value: 4, isNote: true, atMs: 500 }, // not — sayılmaz
    { cell: 2, value: 4, isNote: false, atMs: 1000 }, // 1
    { cell: 3, value: 6, isNote: false, atMs: 2000 }, // 2
    { cell: 3, value: 7, isNote: false, atMs: 2500 }, // üzerine yazma — değişmez
    { cell: 2, value: 0, isNote: false, atMs: 3000 }, // sil → 1
    { cell: 5, value: 8, isNote: false, atMs: 4000 }, // 2
    { cell: 6, value: 9, isNote: false, atMs: 4000 }, // aynı an → tek nokta, 3
  ];
  assert.deepEqual(progressTimeline(PUZZLE, moves), [
    [0, 0],
    [1000, 1],
    [2000, 2],
    [3000, 1],
    [4000, 3],
  ]);
});

test('progressAt ve timeToReach', () => {
  const pts: [number, number][] = [[0, 0], [1000, 1], [2000, 2], [3000, 1], [4000, 3]];
  assert.equal(progressAt(pts, 0), 0);
  assert.equal(progressAt(pts, 999), 0);
  assert.equal(progressAt(pts, 1000), 1);
  assert.equal(progressAt(pts, 3500), 1);
  assert.equal(progressAt(pts, 1e9), 3);
  assert.equal(timeToReach(pts, 2), 2000);
  assert.equal(timeToReach(pts, 3), 4000);
  assert.equal(timeToReach(pts, 4), null);
  assert.equal(timeToReach(pts, 0), 0);
});
