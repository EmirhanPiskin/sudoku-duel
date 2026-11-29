/**
 * Bulmaca jeneratörü.
 *
 * Akış:
 *   1) fillRandom ile dolu, geçerli bir çözüm ızgarası üret
 *   2) Hücreleri (simetrik çiftler hâlinde) rastgele sırayla silmeyi dene
 *   3) Her silmeden sonra tek çözüm kalıyor mu kontrol et; kalmıyorsa geri koy
 *   4) Hedef ipucu sayısına inince ya da silinecek aday kalmayınca dur
 *
 * Zorluk burada belirlenmez; çıkan bulmacayı sonraki adımda teknik bazlı
 * çözücüyle derecelendirip Kolay/Orta/Zor havuzlarına dağıtacağız.
 */
import { CELLS, Grid, countGivens } from './grid';
import { Rng, createRng, shuffle } from './rng';
import { fillRandom, hasUniqueSolution } from './solver';

export interface GenerateOptions {
  seed: number;
  /**
   * Hücreleri 180° döner simetrik çiftler hâlinde siler (klasik görünüm).
   * Kapatılırsa daha az ipuçlu (genelde daha zor) bulmacalar çıkabilir.
   */
  symmetric?: boolean;
  /** Bu sayıya inince silmeyi bırak. Varsayılan 17 (teorik minimum) yani "silinebildiği kadar sil". */
  minGivens?: number;
}

export interface GeneratedPuzzle {
  seed: number;
  puzzle: Grid;
  solution: Grid;
  givens: number;
}

export function generatePuzzle(opts: GenerateOptions): GeneratedPuzzle {
  const { seed, symmetric = true, minGivens = 17 } = opts;
  const rng: Rng = createRng(seed);

  const solution = fillRandom(rng);
  const puzzle = solution.slice();

  // Silme sırası: simetrikse her çiftin temsilcisi (i <= 80 - i), değilse tüm hücreler
  const order = shuffle(
    Array.from({ length: CELLS }, (_, i) => i).filter((i) => !symmetric || i <= 80 - i),
    rng,
  );

  let givens = CELLS;
  for (const i of order) {
    const pair = symmetric ? 80 - i : i;
    const removing = i === pair ? 1 : 2;
    if (givens - removing < minGivens) continue;

    const a = puzzle[i];
    const b = puzzle[pair];
    puzzle[i] = 0;
    puzzle[pair] = 0;

    if (hasUniqueSolution(puzzle)) {
      givens -= removing;
    } else {
      puzzle[i] = a; // geri koy
      puzzle[pair] = b;
    }
  }

  return { seed, puzzle, solution, givens: countGivens(puzzle) };
}
