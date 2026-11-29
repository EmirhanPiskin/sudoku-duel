import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CELLS, countGivens, isValidSolution, parseGrid } from '../src/core/grid';
import { countSolutions, fillRandom, hasUniqueSolution, solve } from '../src/core/solver';
import { createRng } from '../src/core/rng';
import { generatePuzzle } from '../src/core/generator';

// Bilinen tek çözümlü bulmaca (Wikipedia örneği)
const KNOWN =
  '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
const KNOWN_SOLUTION =
  '534678912672195348198342567859761423426853791713924856961537284287419635345286179';

test('bilinen bulmacayı doğru çözer', () => {
  assert.equal(solve(parseGrid(KNOWN))!.join(''), KNOWN_SOLUTION);
});

test('tek çözümlü bulmaca 1 çözüm verir', () => {
  assert.equal(countSolutions(parseGrid(KNOWN)), 1);
});

test('boş ızgara birden çok çözüm verir (limit 2 de durur)', () => {
  assert.equal(countSolutions(new Array(CELLS).fill(0), 2), 2);
});

test('çelişkili ızgara 0 çözüm verir', () => {
  const g = new Array(CELLS).fill(0);
  g[0] = 5;
  g[1] = 5; // aynı satırda iki 5
  assert.equal(countSolutions(g), 0);
});

test('fillRandom geçerli bir çözüm üretir', () => {
  for (let s = 1; s <= 20; s++) assert.ok(isValidSolution(fillRandom(createRng(s))));
});

test('jeneratör: tek çözüm, çözümle uyumlu, deterministik', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const p = generatePuzzle({ seed });
    assert.ok(isValidSolution(p.solution), 'çözüm geçerli');
    assert.ok(hasUniqueSolution(p.puzzle), 'tek çözüm');
    assert.equal(solve(p.puzzle)!.join(''), p.solution.join(''), 'bulmaca çözümle aynı yere çıkıyor');
    p.puzzle.forEach((v, i) => v !== 0 && assert.equal(v, p.solution[i]));
    assert.equal(p.givens, countGivens(p.puzzle));
    // aynı seed → aynı bulmaca
    assert.equal(generatePuzzle({ seed }).puzzle.join(''), p.puzzle.join(''));
  }
});

test('simetri korunur', () => {
  const p = generatePuzzle({ seed: 42, symmetric: true });
  for (let i = 0; i < CELLS; i++) assert.equal(p.puzzle[i] === 0, p.puzzle[80 - i] === 0);
});

test('minGivens alt sınırı aşılmaz', () => {
  const p = generatePuzzle({ seed: 7, minGivens: 36 });
  assert.ok(p.givens >= 36);
});
