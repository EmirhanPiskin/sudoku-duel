/**
 * Deneme (attempt) yaşam döngüsü: aç → hamleler / duraklat / hint → bitir.
 *
 * Her değiştirici işlem transaction içinde denemeyi FOR UPDATE ile kilitler; aynı denemeye
 * eşzamanlı gelen istekler sıraya girer. Süre yalnızca sunucu saatinden (now()) hesaplanır.
 * Çözüm istemciye hiçbir zaman gönderilmez; hint yalnızca tek hücrenin değerini açar.
 */
import { randomInt } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { applyMove, isFull, replay, type Board, type Move } from '@/core/board';
import { parseGrid } from '@/core/grid';
import { getPool, query, queryOne, transaction } from './db';

type Db = Pool | PoolClient;

const MAX_MOVES_PER_BATCH = 500;

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export interface SeqMove extends Move {
  seq: number;
}

/** İstemciye giden deneme görünümü. Çözüm içermez. */
export interface AttemptView {
  attemptId: string;
  status: 'in_progress' | 'solved';
  isFirstAttempt: boolean;
  activeMs: number; // sunucuda bu yanıt anındaki aktif süre
  paused: boolean;
  hintsUsed: number;
  failedChecks: number;
  values: number[];
  notes: number[];
  nextSeq: number;
  finalTimeMs: number | null;
}

interface AttemptRow {
  id: string;
  puzzle_id: number;
  status: 'in_progress' | 'solved';
  is_first_attempt: boolean;
  paused: boolean;
  active_ms: number;
  hints_used: number;
  failed_checks: number;
  final_time_ms: number | null;
}

const ATTEMPT_COLUMNS = `
  a.id, a.puzzle_id, a.status, a.is_first_attempt, a.paused_at IS NOT NULL AS paused,
  coalesce(a.duration_ms, attempt_active_ms(a.started_at, a.paused_at, a.paused_ms, now()))::int AS active_ms,
  a.hints_used, a.failed_checks, a.final_time_ms`;

async function loadMoves(db: Db, attemptId: string): Promise<SeqMove[]> {
  const { rows } = await db.query<{ seq: number; cell: number; value: number; is_note: boolean }>(
    'SELECT seq, cell, value, is_note FROM attempt_moves WHERE attempt_id = $1 ORDER BY seq',
    [attemptId],
  );
  return rows.map((r) => ({ seq: r.seq, cell: r.cell, value: r.value, isNote: r.is_note }));
}

function toView(row: AttemptRow, board: Board, moves: SeqMove[]): AttemptView {
  return {
    attemptId: row.id,
    status: row.status,
    isFirstAttempt: row.is_first_attempt,
    activeMs: row.active_ms,
    paused: row.paused,
    hintsUsed: row.hints_used,
    failedChecks: row.failed_checks,
    values: board.values,
    notes: board.notes,
    nextSeq: (moves.at(-1)?.seq ?? 0) + 1,
    finalTimeMs: row.final_time_ms,
  };
}

async function viewOf(db: Db, attemptId: string, givens: string): Promise<AttemptView> {
  const { rows } = await db.query<AttemptRow>(`SELECT ${ATTEMPT_COLUMNS} FROM attempts a WHERE a.id = $1`, [attemptId]);
  const moves = await loadMoves(db, attemptId);
  return toView(rows[0], replay(parseGrid(givens), moves), moves);
}

/**
 * Bulmaca sayfası açılınca çağrılır.
 *  - Açık deneme varsa onu döner (sayfa yenileme süreyi sıfırlamaz).
 *  - Hiç deneme yoksa ilk denemeyi başlatır.
 *  - Daha önce çözülmüşse: again=false → son çözülen denemeyi döner; again=true → yeni (sıralama dışı) deneme.
 */
export async function openAttempt(userId: string, puzzleId: number, again: boolean): Promise<AttemptView> {
  const puzzle = await queryOne<{ givens: string }>('SELECT givens FROM puzzles WHERE id = $1', [puzzleId]);
  if (!puzzle) throw new ApiError(404, 'not_found', 'Bulmaca bulunamadı');

  const findOpen = () =>
    queryOne<{ id: string }>(
      `SELECT id FROM attempts WHERE user_id = $1 AND puzzle_id = $2 AND status = 'in_progress'`,
      [userId, puzzleId],
    );

  let open = await findOpen();
  if (!open) {
    const last = await queryOne<{ id: string }>(
      `SELECT id FROM attempts WHERE user_id = $1 AND puzzle_id = $2 ORDER BY started_at DESC LIMIT 1`,
      [userId, puzzleId],
    );
    if (last && !again) return viewOf(getPool(), last.id, puzzle.givens);
    // Eşzamanlı iki açılış (ör. iki sekme) kısmi unique indekse çarpar → DO NOTHING, sonra tekrar oku
    await query(
      `INSERT INTO attempts (user_id, puzzle_id, is_first_attempt, opponent_revealed)
       SELECT $1, $2,
              NOT EXISTS (SELECT 1 FROM attempts WHERE user_id = $1 AND puzzle_id = $2),
              EXISTS (SELECT 1 FROM puzzle_reveals WHERE user_id = $1 AND puzzle_id = $2)
       ON CONFLICT DO NOTHING`,
      [userId, puzzleId],
    );
    open = await findOpen();
    if (!open) throw new ApiError(409, 'conflict', 'Deneme açılamadı, tekrar deneyin');
  }
  return viewOf(getPool(), open.id, puzzle.givens);
}

interface LockedAttempt {
  id: string;
  status: 'in_progress' | 'solved';
  paused: boolean;
  givens: string;
  solution: string;
}

/** Denemeyi kilitleyip döner; başkasınınsa ya da yoksa 404. */
async function lockAttempt(client: PoolClient, userId: string, attemptId: string): Promise<LockedAttempt> {
  if (!/^\d+$/.test(attemptId)) throw new ApiError(404, 'not_found', 'Deneme bulunamadı');
  const { rows } = await client.query<LockedAttempt>(
    `SELECT a.id, a.status, a.paused_at IS NOT NULL AS paused, p.givens, p.solution
       FROM attempts a JOIN puzzles p ON p.id = a.puzzle_id
      WHERE a.id = $1 AND a.user_id = $2
        FOR UPDATE OF a`,
    [attemptId, userId],
  );
  if (!rows[0]) throw new ApiError(404, 'not_found', 'Deneme bulunamadı');
  return rows[0];
}

function requireRunning(a: LockedAttempt) {
  if (a.status !== 'in_progress') throw new ApiError(409, 'finished', 'Bu deneme bitmiş');
  if (a.paused) throw new ApiError(409, 'paused', 'Oyun duraklatılmış');
}

async function insertMoves(client: PoolClient, attemptId: string, moves: (SeqMove & { byHint?: boolean })[]) {
  if (!moves.length) return;
  await client.query(
    `INSERT INTO attempt_moves (attempt_id, seq, cell, value, is_note, by_hint)
     SELECT $1, * FROM unnest($2::int[], $3::smallint[], $4::smallint[], $5::boolean[], $6::boolean[])`,
    [
      attemptId,
      moves.map((m) => m.seq),
      moves.map((m) => m.cell),
      moves.map((m) => m.value),
      moves.map((m) => m.isNote),
      moves.map((m) => m.byHint ?? false),
    ],
  );
}

/**
 * Hamle paketi kaydeder. seq istemciden gelir (1'den başlar, ardışık):
 *  - Zaten kayıtlı seq'ler atlanır (ağ hatası sonrası tekrar gönderim güvenli).
 *  - Boşluk varsa ya da hamle tahtada geçersizse paketin tamamı reddedilir.
 *  - pauseAfter: hamlelerle aynı transaction'da duraklat (otomatik duraklatma — sayfa kapanırken tek
 *    keepalive isteği; iki ayrı istek olsa duraklatma hamlelerden önce varıp onları reddettirebilirdi).
 *    Zaten duraklatılmışsa ve yeni hamle yoksa (tekrar gönderim) sorun değil.
 */
export async function recordMoves(
  userId: string,
  attemptId: string,
  incoming: SeqMove[],
  pauseAfter = false,
): Promise<{ nextSeq: number; view: AttemptView | null }> {
  if (!Array.isArray(incoming) || incoming.length > MAX_MOVES_PER_BATCH) {
    throw new ApiError(400, 'bad_request', 'Geçersiz hamle paketi');
  }
  return transaction(async (client) => {
    const a = await lockAttempt(client, userId, attemptId);
    if (a.status !== 'in_progress') throw new ApiError(409, 'finished', 'Bu deneme bitmiş');
    const existing = await loadMoves(client, a.id);
    const board = replay(parseGrid(a.givens), existing);
    let next = (existing.at(-1)?.seq ?? 0) + 1;
    const bySeq = new Map(existing.map((m) => [m.seq, m]));

    const fresh: SeqMove[] = [];
    for (const m of [...incoming].sort((x, y) => x.seq - y.seq)) {
      if (!Number.isInteger(m.seq)) throw new ApiError(400, 'bad_request', 'Geçersiz seq');
      if (m.seq < next) {
        // Tekrar gönderim: aynı hamleyse atla; farklıysa başka bir sekme/cihaz aynı denemeye yazmış
        const old = bySeq.get(m.seq);
        if (old && old.cell === m.cell && old.value === m.value && old.isNote === Boolean(m.isNote)) continue;
        throw new ApiError(409, 'seq_conflict', 'Bu deneme başka bir sekmede değişmiş');
      }
      if (m.seq !== next) throw new ApiError(409, 'seq_gap', `Beklenen seq ${next}, gelen ${m.seq}`);
      const move: SeqMove = { seq: m.seq, cell: m.cell, value: m.value, isNote: Boolean(m.isNote) };
      try {
        applyMove(board, move);
      } catch {
        throw new ApiError(422, 'invalid_move', `Geçersiz hamle (seq ${m.seq})`);
      }
      fresh.push(move);
      next++;
    }
    if (fresh.length && a.paused) throw new ApiError(409, 'paused', 'Oyun duraklatılmış');
    await insertMoves(client, a.id, fresh);
    if (!pauseAfter) return { nextSeq: next, view: null };
    if (!a.paused) await pauseLocked(client, a.id);
    return { nextSeq: next, view: await viewOf(client, a.id, a.givens) };
  });
}

async function pauseLocked(client: PoolClient, attemptId: string) {
  await client.query('UPDATE attempts SET paused_at = now() WHERE id = $1', [attemptId]);
  await client.query(`INSERT INTO attempt_events (attempt_id, type) VALUES ($1, 'pause')`, [attemptId]);
}

export async function pause(userId: string, attemptId: string): Promise<AttemptView> {
  return transaction(async (client) => {
    const a = await lockAttempt(client, userId, attemptId);
    if (a.status === 'in_progress' && !a.paused) await pauseLocked(client, a.id);
    return viewOf(client, a.id, a.givens);
  });
}

export async function resume(userId: string, attemptId: string): Promise<AttemptView> {
  return transaction(async (client) => {
    const a = await lockAttempt(client, userId, attemptId);
    if (a.status === 'in_progress' && a.paused) {
      await client.query(
        `UPDATE attempts
            SET paused_ms = paused_ms + floor(extract(epoch FROM (now() - paused_at)) * 1000)::bigint,
                paused_at = NULL
          WHERE id = $1`,
        [a.id],
      );
      await client.query(`INSERT INTO attempt_events (attempt_id, type) VALUES ($1, 'resume')`, [a.id]);
    }
    return viewOf(client, a.id, a.givens);
  });
}

/**
 * Hint: seçili (verilmemiş) hücrenin doğru değerini yazar; hücre yoksa ya da verilmiş bir hücreyse
 * rastgele boş hücreyi açar. +30 sn ceza (hints_used üzerinden final_time_ms'e yansır).
 * seq istemcinin sıradaki seq'i olmalı — hint de hamle kaydına girer (by_hint).
 */
export async function hint(
  userId: string,
  attemptId: string,
  seq: number,
  cell: number | null,
): Promise<{ cell: number; value: number; hintsUsed: number; nextSeq: number }> {
  return transaction(async (client) => {
    const a = await lockAttempt(client, userId, attemptId);
    requireRunning(a);
    const moves = await loadMoves(client, a.id);
    const expected = (moves.at(-1)?.seq ?? 0) + 1;
    if (seq !== expected) throw new ApiError(409, 'seq_gap', `Beklenen seq ${expected}, gelen ${seq}`);
    const board = replay(parseGrid(a.givens), moves);
    const solution = parseGrid(a.solution);

    let target: number;
    if (cell !== null && Number.isInteger(cell) && cell >= 0 && cell < 81 && !board.givens[cell]) {
      target = cell;
    } else {
      const empty = board.values.flatMap((v, i) => (v === 0 ? [i] : []));
      if (!empty.length) throw new ApiError(422, 'no_empty_cell', 'Boş hücre yok — ipucu için bir hücre seç');
      target = empty[randomInt(empty.length)];
    }

    await insertMoves(client, a.id, [{ seq, cell: target, value: solution[target], isNote: false, byHint: true }]);
    const { rows } = await client.query<{ hints_used: number }>(
      'UPDATE attempts SET hints_used = hints_used + 1 WHERE id = $1 RETURNING hints_used',
      [a.id],
    );
    await client.query(`INSERT INTO attempt_events (attempt_id, type) VALUES ($1, 'hint')`, [a.id]);
    return { cell: target, value: solution[target], hintsUsed: rows[0].hints_used, nextSeq: seq + 1 };
  });
}

/**
 * Bitir: ızgara doluysa çözümle karşılaştırır.
 * Yanlışsa hangi hücre olduğu söylenmez, süre akmaya devam eder, ek ceza yok (yalnızca sayaç + olay).
 */
export async function finish(userId: string, attemptId: string): Promise<{ correct: boolean; view: AttemptView }> {
  return transaction(async (client) => {
    const a = await lockAttempt(client, userId, attemptId);
    requireRunning(a);
    const board = replay(parseGrid(a.givens), await loadMoves(client, a.id));
    if (!isFull(board)) throw new ApiError(422, 'not_full', 'Izgara henüz dolu değil');

    const correct = board.values.join('') === a.solution;
    if (correct) {
      await client.query(
        `UPDATE attempts
            SET status = 'solved', finished_at = now(),
                duration_ms = attempt_active_ms(started_at, paused_at, paused_ms, now())
          WHERE id = $1`,
        [a.id],
      );
    } else {
      await client.query('UPDATE attempts SET failed_checks = failed_checks + 1 WHERE id = $1', [a.id]);
      await client.query(`INSERT INTO attempt_events (attempt_id, type) VALUES ($1, 'check_failed')`, [a.id]);
    }
    return { correct, view: await viewOf(client, a.id, a.givens) };
  });
}
