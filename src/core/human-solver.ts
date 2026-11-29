/**
 * Teknik bazlı "insan gibi" çözücü.
 *
 * Her adımda listedeki EN KOLAY uygulanabilir tekniği dener, bir ilerleme
 * (yerleştirme veya aday eleme) olunca baştan başlar. Böylece bir bulmacayı
 * çözmek için gereken en zor teknik ve toplam "emek" skoru ortaya çıkar.
 *
 * Bu modül zorluk derecelendirmenin temeli; ileride "akıllı ipucu"
 * (neden bu hücre? açıklaması) için de kullanılabilir.
 */
import { CELLS, Grid, PEERS, boxOf, colOf, rowOf } from './grid';

// ---------------------------------------------------------------------------
// Birimler (unit): 9 satır + 9 sütun + 9 kutu = 27 grup
// ---------------------------------------------------------------------------
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const ROWS = range(9).map((r) => range(9).map((c) => r * 9 + c));
export const COLS = range(9).map((c) => range(9).map((r) => r * 9 + c));
export const BOXES = range(9).map((b) => range(81).filter((i) => boxOf(i) === b));
export const UNITS = [...ROWS, ...COLS, ...BOXES];

const PEER_SET = PEERS.map((p) => new Set(p));
const sees = (a: number, b: number) => PEER_SET[a].has(b);

const bitOf = (d: number) => 1 << (d - 1);
const popcount = (x: number) => {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
};
const digitsOf = (mask: number) => range(9).filter((k) => mask & (1 << k)).map((k) => k + 1);

/** n elemanlı tüm kombinasyonlar. */
function combinations<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  const rec = (start: number, acc: T[]) => {
    if (acc.length === n) return void out.push(acc.slice());
    for (let i = start; i < arr.length; i++) {
      acc.push(arr[i]);
      rec(i + 1, acc);
      acc.pop();
    }
  };
  rec(0, []);
  return out;
}

// ---------------------------------------------------------------------------
// Teknikler
// ---------------------------------------------------------------------------
export type Technique =
  | 'hiddenSingle'
  | 'nakedSingle'
  | 'pointing'
  | 'claiming'
  | 'nakedPair'
  | 'hiddenPair'
  | 'nakedTriple'
  | 'hiddenTriple'
  | 'xWing'
  | 'xyWing'
  | 'swordfish';

/**
 * Her tekniğin bir uygulamasının "emek" puanı. Skor = tüm adımların toplamı.
 * Aynı seviyedeki bulmacaları kolaydan zora sıralamak için kullanılır.
 */
export const TECHNIQUE_WEIGHT: Record<Technique, number> = {
  hiddenSingle: 1,
  nakedSingle: 2,
  pointing: 5,
  claiming: 5,
  nakedPair: 8,
  hiddenPair: 10,
  nakedTriple: 15,
  hiddenTriple: 20,
  xWing: 25,
  xyWing: 30,
  swordfish: 35,
};

/** Çözücünün deneme sırası (kolaydan zora). */
export const TECHNIQUE_ORDER: Technique[] = [
  'hiddenSingle',
  'nakedSingle',
  'pointing',
  'claiming',
  'nakedPair',
  'hiddenPair',
  'nakedTriple',
  'hiddenTriple',
  'xWing',
  'xyWing',
  'swordfish',
];

class Board {
  values: Grid;
  cand: number[]; // dolu hücrelerde 0

  constructor(grid: Grid) {
    this.values = grid.slice();
    this.cand = new Array(CELLS).fill(0);
    for (let i = 0; i < CELLS; i++) {
      if (this.values[i] !== 0) continue;
      let used = 0;
      for (const p of PEERS[i]) if (this.values[p]) used |= bitOf(this.values[p]);
      this.cand[i] = 0x1ff & ~used;
    }
  }

  assign(i: number, d: number) {
    this.values[i] = d;
    this.cand[i] = 0;
    const b = ~bitOf(d);
    for (const p of PEERS[i]) this.cand[p] &= b;
  }

  /** i hücresinden mask'taki adayları siler; bir şey silindiyse true. */
  eliminate(i: number, mask: number): boolean {
    if (this.cand[i] & mask) {
      this.cand[i] &= ~mask;
      return true;
    }
    return false;
  }

  solved() {
    return this.values.every((v) => v !== 0);
  }

  /** Boş ama adayı kalmamış hücre varsa çelişki. */
  broken() {
    for (let i = 0; i < CELLS; i++) if (this.values[i] === 0 && this.cand[i] === 0) return true;
    return false;
  }

  emptyIn(unit: number[]) {
    return unit.filter((i) => this.values[i] === 0);
  }
}

type Step = (b: Board) => boolean;

const hiddenSingle: Step = (b) => {
  // Kutular önce: insanlar kutu içinde "tek yer"i daha kolay görür
  for (const unit of [...BOXES, ...ROWS, ...COLS]) {
    for (let d = 1; d <= 9; d++) {
      const bit = bitOf(d);
      let pos = -1;
      let count = 0;
      for (const i of unit) {
        if (b.cand[i] & bit) {
          pos = i;
          count++;
        }
      }
      if (count === 1) {
        b.assign(pos, d);
        return true;
      }
    }
  }
  return false;
};

const nakedSingle: Step = (b) => {
  for (let i = 0; i < CELLS; i++) {
    if (b.values[i] === 0 && popcount(b.cand[i]) === 1) {
      b.assign(i, digitsOf(b.cand[i])[0]);
      return true;
    }
  }
  return false;
};

/** Pointing: bir kutudaki d adayları tek satır/sütundaysa, o satır/sütunun kutu dışından d silinir. */
const pointing: Step = (b) => {
  for (let box = 0; box < 9; box++) {
    for (let d = 1; d <= 9; d++) {
      const bit = bitOf(d);
      const cells = BOXES[box].filter((i) => b.cand[i] & bit);
      if (cells.length < 2) continue;
      for (const [lineOf, lines] of [[rowOf, ROWS], [colOf, COLS]] as const) {
        const l = lineOf(cells[0]);
        if (!cells.every((i) => lineOf(i) === l)) continue;
        let progress = false;
        for (const j of lines[l]) if (boxOf(j) !== box) progress = b.eliminate(j, bit) || progress;
        if (progress) return true;
      }
    }
  }
  return false;
};

/** Claiming (box/line reduction): satır/sütundaki d adayları tek kutudaysa, kutunun geri kalanından d silinir. */
const claiming: Step = (b) => {
  for (const [lines, lineOf] of [[ROWS, rowOf], [COLS, colOf]] as const) {
    for (let l = 0; l < 9; l++) {
      for (let d = 1; d <= 9; d++) {
        const bit = bitOf(d);
        const cells = lines[l].filter((i) => b.cand[i] & bit);
        if (cells.length < 2) continue;
        const box = boxOf(cells[0]);
        if (!cells.every((i) => boxOf(i) === box)) continue;
        let progress = false;
        for (const j of BOXES[box]) if (lineOf(j) !== l) progress = b.eliminate(j, bit) || progress;
        if (progress) return true;
      }
    }
  }
  return false;
};

/** Naked subset: n hücrenin adaylarının birleşimi tam n rakamsa, birimin diğer hücrelerinden silinir. */
const nakedSubset = (n: number): Step => (b) => {
  for (const unit of UNITS) {
    const empties = b.emptyIn(unit).filter((i) => popcount(b.cand[i]) <= n);
    if (empties.length < n) continue;
    for (const combo of combinations(empties, n)) {
      const union = combo.reduce((m, i) => m | b.cand[i], 0);
      if (popcount(union) !== n) continue;
      let progress = false;
      for (const j of unit) if (!combo.includes(j)) progress = b.eliminate(j, union) || progress;
      if (progress) return true;
    }
  }
  return false;
};

/** Hidden subset: n rakam birimde sadece aynı n hücrede geçiyorsa, o hücrelerdeki diğer adaylar silinir. */
const hiddenSubset = (n: number): Step => (b) => {
  for (const unit of UNITS) {
    const empties = b.emptyIn(unit);
    if (empties.length <= n) continue;
    const digits = range(9)
      .map((k) => k + 1)
      .filter((d) => {
        const c = empties.filter((i) => b.cand[i] & bitOf(d)).length;
        return c >= 1 && c <= n;
      });
    for (const combo of combinations(digits, n)) {
      const mask = combo.reduce((m, d) => m | bitOf(d), 0);
      const cells = empties.filter((i) => b.cand[i] & mask);
      if (cells.length !== n) continue;
      let progress = false;
      for (const i of cells) progress = b.eliminate(i, ~mask & 0x1ff) || progress;
      if (progress) return true;
    }
  }
  return false;
};

/** Fish (n=2 X-Wing, n=3 Swordfish): satır bazlı ve sütun bazlı. */
const fish = (n: number): Step => (b) => {
  for (let d = 1; d <= 9; d++) {
    const bit = bitOf(d);
    for (const [base, cover, coverOf] of [
      [ROWS, COLS, colOf],
      [COLS, ROWS, rowOf],
    ] as const) {
      // Her taban hattında d'nin bulunduğu çapraz-hat indeksleri
      const lines = range(9)
        .map((l) => ({ l, xs: base[l].filter((i) => b.cand[i] & bit).map(coverOf) }))
        .filter((x) => x.xs.length >= 2 && x.xs.length <= n);
      if (lines.length < n) continue;
      for (const combo of combinations(lines, n)) {
        const coverSet = new Set(combo.flatMap((x) => x.xs));
        if (coverSet.size !== n) continue;
        const baseSet = new Set(combo.map((x) => x.l));
        let progress = false;
        for (const c of coverSet) {
          for (const j of cover[c]) {
            const baseIdx = base === ROWS ? rowOf(j) : colOf(j);
            if (!baseSet.has(baseIdx)) progress = b.eliminate(j, bit) || progress;
          }
        }
        if (progress) return true;
      }
    }
  }
  return false;
};

/** XY-Wing: pivot {a,b}, kanatlar {a,c} ve {b,c}; iki kanadı da gören hücrelerden c silinir. */
const xyWing: Step = (b) => {
  const bivalue = range(CELLS).filter((i) => b.values[i] === 0 && popcount(b.cand[i]) === 2);
  for (const pivot of bivalue) {
    const pm = b.cand[pivot];
    const wings = bivalue.filter((w) => w !== pivot && sees(pivot, w) && popcount(b.cand[w] & pm) === 1);
    for (let x = 0; x < wings.length; x++) {
      for (let y = x + 1; y < wings.length; y++) {
        const w1 = b.cand[wings[x]];
        const w2 = b.cand[wings[y]];
        const shared1 = w1 & pm;
        const shared2 = w2 & pm;
        if (shared1 === shared2) continue; // kanatlar pivotun farklı rakamlarını paylaşmalı
        const c1 = w1 & ~pm;
        const c2 = w2 & ~pm;
        if (c1 !== c2 || popcount(c1) !== 1) continue;
        let progress = false;
        for (let j = 0; j < CELLS; j++) {
          if (j === wings[x] || j === wings[y] || j === pivot) continue;
          if (sees(j, wings[x]) && sees(j, wings[y])) progress = b.eliminate(j, c1) || progress;
        }
        if (progress) return true;
      }
    }
  }
  return false;
};

const STEPS: Record<Technique, Step> = {
  hiddenSingle,
  nakedSingle,
  pointing,
  claiming,
  nakedPair: nakedSubset(2),
  hiddenPair: hiddenSubset(2),
  nakedTriple: nakedSubset(3),
  hiddenTriple: hiddenSubset(3),
  xWing: fish(2),
  xyWing,
  swordfish: fish(3),
};

// ---------------------------------------------------------------------------
// Dışa açık API
// ---------------------------------------------------------------------------
export interface HumanSolveResult {
  solved: boolean;
  /** Çözücünün takıldığı ya da bitirdiği andaki ızgara. */
  grid: Grid;
  /** Teknik başına kullanım sayısı. */
  usage: Partial<Record<Technique, number>>;
  /** Kullanılan en zor teknik (TECHNIQUE_ORDER sırasına göre). */
  hardest: Technique | null;
  /** Toplam emek skoru. */
  score: number;
}

export interface HumanSolveOptions {
  /** Sadece bu tekniklere izin ver (varsayılan: hepsi). */
  allowed?: Technique[];
  /** Test için: her adımdan sonra çağrılır (aday listeleri dahil). */
  onStep?: (t: Technique, values: Grid, cand: number[]) => void;
}

export function humanSolve(grid: Grid, opts: HumanSolveOptions = {}): HumanSolveResult {
  const allowed = opts.allowed ?? TECHNIQUE_ORDER;
  const order = TECHNIQUE_ORDER.filter((t) => allowed.includes(t));
  const b = new Board(grid);
  const usage: Partial<Record<Technique, number>> = {};
  let hardestIdx = -1;
  let score = 0;

  outer: while (!b.solved()) {
    if (b.broken()) break;
    for (const t of order) {
      if (STEPS[t](b)) {
        usage[t] = (usage[t] ?? 0) + 1;
        score += TECHNIQUE_WEIGHT[t];
        hardestIdx = Math.max(hardestIdx, TECHNIQUE_ORDER.indexOf(t));
        opts.onStep?.(t, b.values, b.cand);
        continue outer;
      }
    }
    break; // hiçbir teknik ilerleme sağlamadı
  }

  return {
    solved: b.solved(),
    grid: b.values,
    usage,
    hardest: hardestIdx >= 0 ? TECHNIQUE_ORDER[hardestIdx] : null,
    score,
  };
}
