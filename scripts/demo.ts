/**
 * Örnek bulmacalar üretir ve süre/ipucu istatistiği basar.
 * Çalıştırma: npx tsx scripts/demo.ts [adet]
 */
import { generatePuzzle } from '../src/core/generator';
import { prettyGrid } from '../src/core/grid';

const n = Number(process.argv[2] ?? 200);

const first = generatePuzzle({ seed: 1 });
console.log(`Seed 1 — ${first.givens} ipucu\n`);
console.log(prettyGrid(first.puzzle));
console.log('\nÇözüm:\n');
console.log(prettyGrid(first.solution));

const t0 = performance.now();
const givens: number[] = [];
for (let seed = 1; seed <= n; seed++) givens.push(generatePuzzle({ seed }).givens);
const ms = performance.now() - t0;

givens.sort((a, b) => a - b);
const avg = givens.reduce((a, b) => a + b, 0) / n;
console.log(`\n${n} bulmaca: toplam ${ms.toFixed(0)} ms, bulmaca başına ${(ms / n).toFixed(1)} ms`);
console.log(`İpucu sayısı: min ${givens[0]}, ortalama ${avg.toFixed(1)}, max ${givens[n - 1]}`);
