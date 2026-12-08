import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accusativeSuffix, nameSuffix, rivalSolvedText } from '../src/core/notify';

test('isim ekleri: ünlü uyumu + sertleşme', () => {
  const cases: [string, string, string][] = [
    ['Belinay', "'da", "'dan"],
    ['Emirhan', "'da", "'dan"],
    ['Mert', "'te", "'ten"],
    ['Ece', "'de", "'den"],
    ['Burak', "'ta", "'tan"],
    ['Gül', "'de", "'den"],
    ['İLKAY', "'da", "'dan"],
  ];
  for (const [name, loc, abl] of cases) {
    assert.equal(nameSuffix(name, 'loc'), loc, name);
    assert.equal(nameSuffix(name, 'abl'), abl, name);
  }
  const dative: [string, string][] = [
    ['Emirhan', "'a"],
    ['Belinay', "'a"],
    ['Mert', "'e"],
    ['Ece', "'ye"],
    ['Burcu', "'ya"],
    ['Gül', "'e"],
  ];
  for (const [name, dat] of dative) assert.equal(nameSuffix(name, 'dat'), dat, name);
});

test('sayı + belirtme hâli eki (Türkçe ünlü uyumu)', () => {
  const cases: [number, string][] = [
    [1, "'i"], [2, "'yi"], [3, "'ü"], [4, "'ü"], [5, "'i"], [6, "'yı"], [7, "'yi"], [8, "'i"], [9, "'u"],
    [10, "'u"], [12, "'yi"], [20, "'yi"], [30, "'u"], [40, "'ı"], [50, "'yi"], [46, "'yı"], [33, "'ü"], [100, "'ü"],
  ];
  for (const [n, s] of cases) assert.equal(accusativeSuffix(n), s, String(n));
});

test('ben çözmediysem süre yok, "senin sıran"', () => {
  assert.equal(
    rivalSolvedText({ actorName: 'Belinay', difficulty: 'hard', number: 12, actorMs: null, mine: null }),
    "Belinay Zor #12'yi çözdü, senin sıran 👀",
  );
});

test('göz açtıysam süre görünür', () => {
  assert.equal(
    rivalSolvedText({ actorName: 'Belinay', difficulty: 'medium', number: 9, actorMs: 571_000, mine: null }),
    "Belinay Orta #9'u 9:31 sürede çözdü, senin sıran 👀",
  );
});

test('ben çözdüysem düello sonucu', () => {
  const base = { actorName: 'Belinay', difficulty: 'easy' as const, number: 40, actorMs: 571_000 };
  assert.equal(rivalSolvedText({ ...base, mine: { ms: 462_000, result: 'win' } }), "Belinay Kolay #40'ı 9:31 sürede çözdü — sen gerçekten ondan çok daha iyisin 🏆 (7:42)");
  assert.equal(rivalSolvedText({ ...base, mine: { ms: 600_000, result: 'loss' } }), "Belinay Kolay #40'ı 9:31 sürede çözdü — artık onun senden daha iyi olduğunu kabul etmelisin (senin süren 10:00)");
  assert.equal(rivalSolvedText({ ...base, mine: { ms: 571_000, result: 'draw' } }), "Belinay Kolay #40'ı 9:31 sürede çözdü — berabere! (9:31)");
});
