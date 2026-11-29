/**
 * Zorluk derecelendirme ve hedef seviyeye göre bulmaca üretimi.
 *
 * Seviye = çözüm için GEREKEN en zor tekniğin katmanı.
 * Eşikler bu dosyadaki DIFFICULTY_CONFIG'ten ayarlanır; "Zor ne kadar zor olsun"
 * kararı burada verilecek.
 */
import { CELLS, Grid, countGivens } from './grid';
import { createRng, shuffle } from './rng';
import { generatePuzzle } from './generator';
import { HumanSolveResult, Technique, humanSolve } from './human-solver';

export type Difficulty = 'easy' | 'medium' | 'hard';
export const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

export const DIFFICULTY_LABEL_TR: Record<Difficulty, string> = {
  easy: 'Kolay',
  medium: 'Orta',
  hard: 'Zor',
};

/** Tekniklerin katmanı: 0 = Kolay, 1 = Orta, 2 = Zor. */
export const TECHNIQUE_TIER: Record<Technique, number> = {
  hiddenSingle: 0,
  nakedSingle: 0,
  pointing: 1,
  claiming: 1,
  nakedPair: 1,
  hiddenPair: 1,
  nakedTriple: 2,
  hiddenTriple: 2,
  xWing: 2,
  xyWing: 2,
  swordfish: 2,
};

/** Bizim tekniklerle çözülemeyen bulmacanın katmanı (Uzman+; havuza alınmaz). */
export const TIER_UNSOLVABLE = 3;

export interface DifficultyConfig {
  tier: number;
  /** En az kaç rakam verilmiş olmalı (Kolay'ı hızlı ve keyifli tutmak için). */
  minGivens: number;
}

export const DIFFICULTY_CONFIG: Record<Difficulty, DifficultyConfig> = {
  easy: { tier: 0, minGivens: 36 },
  medium: { tier: 1, minGivens: 28 },
  hard: { tier: 2, minGivens: 0 },
};

export interface Grade {
  tier: number;
  result: HumanSolveResult;
}

export function grade(puzzle: Grid): Grade {
  const result = humanSolve(puzzle);
  const tier = !result.solved
    ? TIER_UNSOLVABLE
    : result.hardest
      ? TECHNIQUE_TIER[result.hardest]
      : 0;
  return { tier, result };
}

export interface RatedPuzzle {
  seed: number;
  difficulty: Difficulty;
  puzzle: Grid;
  solution: Grid;
  givens: number;
  score: number;
  hardest: Technique | null;
  usage: HumanSolveResult['usage'];
}

/**
 * Verilen seed'den hedef seviyede bir bulmaca üretmeye çalışır; olmazsa null.
 *
 * 1) Minimal (silinebildiği kadar silinmiş) bir bulmaca üret
 * 2) Seviyesi hedeften zorsa veya ipucu sayısı azsa, çözümden simetrik
 *    çiftler hâlinde rakam geri ekle (tek çözüm bozulmaz, sadece kolaylaşır)
 * 3) Hedef seviyeye ve rakam sayısına ulaşınca dur; hedefin altına düşerse vazgeç
 */
export function generateRated(seed: number, difficulty: Difficulty): RatedPuzzle | null {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const base = generatePuzzle({ seed, symmetric: true });
  const puzzle = base.puzzle.slice();

  let g = grade(puzzle);
  if (g.tier < cfg.tier) return null; // zaten hedeften kolay

  const rng = createRng(seed ^ 0x9e3779b9);
  const addOrder = shuffle(
    Array.from({ length: CELLS }, (_, i) => i).filter((i) => i <= 80 - i && puzzle[i] === 0),
    rng,
  );

  for (const i of [null, ...addOrder]) {
    if (i !== null) {
      puzzle[i] = base.solution[i];
      puzzle[80 - i] = base.solution[80 - i];
      g = grade(puzzle);
      if (g.tier < cfg.tier) return null; // fazla kolaylaştı
    }
    if (g.tier === cfg.tier && countGivens(puzzle) >= cfg.minGivens) {
      return {
        seed,
        difficulty,
        puzzle: puzzle.slice(),
        solution: base.solution,
        givens: countGivens(puzzle),
        score: g.result.score,
        hardest: g.result.hardest,
        usage: g.result.usage,
      };
    }
  }
  return null;
}
