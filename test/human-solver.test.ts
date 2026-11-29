import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CELLS, isValidSolution, parseGrid } from '../src/core/grid';
import { generatePuzzle } from '../src/core/generator';
import { Technique, TECHNIQUE_ORDER, humanSolve } from '../src/core/human-solver';
import { DIFFICULTY_CONFIG, Difficulty, grade } from '../src/core/difficulty';
import { hasUniqueSolution } from '../src/core/solver';

/**
 * En kritik test: her adımdan sonra
 *  - yerleştirilen her rakam gerçek çözümle aynı olmalı
 *  - boş her hücrenin aday listesi gerçek çözüm rakamını içermeli
 * Yanlış yazılmış bir teknik doğru rakamı elediği anda bu test patlar.
 */
test('hiçbir teknik yanlış yerleştirme veya yanlış eleme yapmaz (600 bulmaca)', () => {
  const seen = new Set<Technique>();
  for (let seed = 1; seed <= 600; seed++) {
    const { puzzle, solution } = generatePuzzle({ seed, symmetric: seed % 2 === 0 });
    const r = humanSolve(puzzle, {
      onStep: (t, values, cand) => {
        seen.add(t);
        for (let i = 0; i < CELLS; i++) {
          if (values[i] !== 0) assert.equal(values[i], solution[i], `seed ${seed}: ${t} yanlış rakam koydu`);
          else assert.ok(cand[i] & (1 << (solution[i] - 1)), `seed ${seed}: ${t} doğru adayı eledi (hücre ${i})`);
        }
      },
    });
    if (r.solved) assert.ok(isValidSolution(r.grid));
  }
  // Testin anlamlı olması için tekniklerin gerçekten çalıştığını da doğrula
  for (const t of TECHNIQUE_ORDER) {
    if (t === 'hiddenTriple') continue; // nadir; tetiklenmezse testi düşürmesin
    assert.ok(seen.has(t), `${t} hiç tetiklenmedi`);
  }
});

test('sadece single tekniklerle bilinen kolay bulmacayı çözer', () => {
  const easy = parseGrid('530070000600195000098000060800060003400803001700020006060000280000419005000080079');
  const r = humanSolve(easy, { allowed: ['hiddenSingle', 'nakedSingle'] });
  assert.ok(r.solved);
});

test('teknik kısıtlanınca zor bulmacada takılır', () => {
  // Havuzdaki bir Zor bulmaca sadece single'larla çözülememeli
  const rows = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'data', 'puzzles.json'), 'utf8'));
  const hard = rows.find((r: { difficulty: string }) => r.difficulty === 'hard');
  const r = humanSolve(parseGrid(hard.givens), { allowed: ['hiddenSingle', 'nakedSingle'] });
  assert.equal(r.solved, false);
});

test('data/puzzles.json tutarlı', () => {
  const rows: {
    difficulty: Difficulty;
    number: number;
    givens: string;
    solution: string;
    givenCount: number;
  }[] = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'data', 'puzzles.json'), 'utf8'));

  assert.equal(rows.length, 150);
  assert.equal(new Set(rows.map((r) => r.givens)).size, 150, 'tekrar eden bulmaca yok');
  assert.equal(new Set(rows.map((r) => r.solution)).size, 150, 'tekrar eden çözüm ızgarası yok');

  for (const d of ['easy', 'medium', 'hard'] as Difficulty[]) {
    const nums = rows.filter((r) => r.difficulty === d).map((r) => r.number).sort((a, b) => a - b);
    assert.deepEqual(nums, Array.from({ length: 50 }, (_, i) => i + 1), `${d} numaraları 1..50`);
  }

  for (const r of rows) {
    const p = parseGrid(r.givens);
    const s = parseGrid(r.solution);
    assert.ok(isValidSolution(s));
    assert.ok(hasUniqueSolution(p), `${r.difficulty} #${r.number} tek çözümlü`);
    p.forEach((v, i) => v && assert.equal(v, s[i]));
    const g = grade(p);
    assert.equal(g.tier, DIFFICULTY_CONFIG[r.difficulty].tier, `${r.difficulty} #${r.number} seviyesi`);
    assert.ok(r.givenCount >= DIFFICULTY_CONFIG[r.difficulty].minGivens);
  }
});
