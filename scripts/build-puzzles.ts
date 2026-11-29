/**
 * Bulmaca havuzunu üretir: her seviyeden PER_LEVEL adet.
 *
 * Çıktılar:
 *   data/puzzles.json  — uygulama / test için
 *   data/seed.sql      — PostgreSQL INSERT'leri (tablo db/migrations/001_init.sql'de)
 *
 * Çalıştırma: npm run build:puzzles [-- adet]
 * Aynı parametrelerle her çalıştırma birebir aynı havuzu üretir (deterministik).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  DIFFICULTIES,
  DIFFICULTY_LABEL_TR,
  Difficulty,
  RatedPuzzle,
  generateRated,
} from '../src/core/difficulty';
import { serializeGrid } from '../src/core/grid';

const PER_LEVEL = Number(process.argv[2] ?? 50);
const MAX_SEED = 200_000;
const OUT_DIR = join(import.meta.dirname, '..', 'data');

// En nadir çıkan seviyeyi önce dene ki kolay olan her seed'i kapmasın
const TRY_ORDER: Difficulty[] = ['hard', 'medium', 'easy'];

const buckets: Record<Difficulty, RatedPuzzle[]> = { easy: [], medium: [], hard: [] };
const full = (d: Difficulty) => buckets[d].length >= PER_LEVEL;

const t0 = performance.now();
let seed = 0;
while (!DIFFICULTIES.every(full)) {
  seed++;
  if (seed > MAX_SEED) throw new Error('Seed limiti aşıldı; eşikleri gevşetmek gerekebilir');
  for (const d of TRY_ORDER) {
    if (full(d)) continue;
    const r = generateRated(seed, d);
    if (r) {
      buckets[d].push(r);
      break; // her seed tek seviyeye
    }
  }
}

// Seviye içinde emek skoruna göre sırala → #1 en kolay, #50 en zor
for (const d of DIFFICULTIES) {
  buckets[d].sort((a, b) => a.score - b.score || b.givens - a.givens || a.seed - b.seed);
}

interface PuzzleRow {
  difficulty: Difficulty;
  number: number;
  seed: number;
  givens: string;
  solution: string;
  givenCount: number;
  score: number;
  hardestTechnique: string | null;
  techniques: Record<string, number>;
}

const rows: PuzzleRow[] = DIFFICULTIES.flatMap((d) =>
  buckets[d].map((p, idx) => ({
    difficulty: d,
    number: idx + 1,
    seed: p.seed,
    givens: serializeGrid(p.puzzle),
    solution: serializeGrid(p.solution),
    givenCount: p.givens,
    score: p.score,
    hardestTechnique: p.hardest,
    techniques: p.usage as Record<string, number>,
  })),
);

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, 'puzzles.json'), JSON.stringify(rows, null, 2) + '\n');

const q = (s: string | null) => (s === null ? 'NULL' : `'${s.replace(/'/g, "''")}'`);
const sql = `-- Otomatik üretildi: scripts/build-puzzles.ts — elle düzenlemeyin
BEGIN;

-- Tablo tanımı: db/migrations/001_init.sql (önce npm run db:migrate)
-- Var olan bulmacalara dokunulmaz (üzerinde denemeler olabilir)
INSERT INTO puzzles (difficulty, number, seed, givens, solution, given_count, score, hardest_technique, techniques) VALUES
${rows
  .map(
    (r) =>
      `  (${q(r.difficulty)}, ${r.number}, ${r.seed}, ${q(r.givens)}, ${q(r.solution)}, ${r.givenCount}, ${r.score}, ${q(r.hardestTechnique)}, ${q(JSON.stringify(r.techniques))})`,
  )
  .join(',\n')}
ON CONFLICT (difficulty, number) DO NOTHING;

COMMIT;
`;
writeFileSync(join(OUT_DIR, 'seed.sql'), sql);

// Özet
const ms = performance.now() - t0;
console.log(`${rows.length} bulmaca, ${seed} seed denendi, ${(ms / 1000).toFixed(1)} sn\n`);
for (const d of DIFFICULTIES) {
  const b = buckets[d];
  const gv = b.map((p) => p.givens);
  const tech: Record<string, number> = {};
  b.forEach((p) => (tech[p.hardest ?? '-'] = (tech[p.hardest ?? '-'] ?? 0) + 1));
  console.log(
    `${DIFFICULTY_LABEL_TR[d].padEnd(6)} skor ${b[0].score}–${b.at(-1)!.score} | ` +
      `rakam ${Math.min(...gv)}–${Math.max(...gv)} | en zor teknik: ${JSON.stringify(tech)}`,
  );
}
