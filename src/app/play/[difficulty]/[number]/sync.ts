/**
 * İstemci ↔ sunucu senkronu: tek sıralı kuyruk.
 *
 * Hamleler ekranda anında uygulanır, buraya `push` edilir; kısa bir gecikmeyle paket hâlinde gönderilir.
 * Duraklat/hint/bitir gibi işlemler kuyruğa girer ve önce bekleyen hamleleri gönderir — böylece
 * sunucu her şeyi istemcideki sırayla görür. Ağ hatası / 5xx: üstel bekleme ile sonsuza dek tekrar.
 * 4xx: tekrar denemenin anlamı yok → çağırana (moves için onFatal'a) iletilir.
 */
import type { Move } from '@/core/board';

export class ApiFailure extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function postJson<T>(url: string, body: unknown, keepalive = false): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    keepalive,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiFailure(res.status, data.error ?? `http_${res.status}`, data.message ?? 'Beklenmeyen hata');
  return data as T;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const isRetryable = (e: unknown) => !(e instanceof ApiFailure) || e.status >= 500;

export type SyncStatus = 'ok' | 'pending' | 'offline';

export interface Sync {
  push(moves: Move[]): void;
  action<T>(name: 'pause' | 'resume' | 'finish', body?: object): Promise<T>;
  hint<T>(cell: number | null): Promise<T>;
  /** Otomatik duraklatma: bekleyen hamleler + duraklat, tek istekte (keepalive — sekme dondurulsa da gider). */
  autoPause<T>(): Promise<T>;
  /** Sayfa kapanırken / ekrandan çıkarken: bekleyen hamleleri yolla ve duraklat (en iyi çaba, yanıt beklenmez). */
  exitAndPause(): void;
  dispose(): void;
}

interface Options {
  attemptId: string;
  nextSeq: number;
  onStatus: (s: SyncStatus) => void;
  onFatal: (e: unknown) => void;
}

const DEBOUNCE_MS = 400;
const BATCH = 200;

export function createSync({ attemptId, nextSeq, onStatus, onFatal }: Options): Sync {
  let seq = nextSeq;
  let pending: (Move & { seq: number })[] = [];
  let tail: Promise<unknown> = Promise.resolve();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;
  const url = (action: string) => `/api/attempts/${attemptId}/${action}`;

  async function post<T>(action: string, body: object, keepalive = false): Promise<T> {
    for (let i = 0; ; i++) {
      try {
        return await postJson<T>(url(action), body, keepalive);
      } catch (e) {
        if (disposed || !isRetryable(e)) throw e;
        onStatus('offline');
        await sleep(Math.min(1000 * 2 ** i, 10_000));
      }
    }
  }

  async function flushNow() {
    while (pending.length && !disposed) {
      const batch = pending.slice(0, BATCH);
      await post('moves', { moves: batch });
      pending = pending.slice(batch.length);
    }
    onStatus('ok');
  }

  // Görevler sırayla çalışır; biri hata verse de kuyruk tıkanmaz
  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const p = tail.then(task);
    tail = p.catch(() => {});
    return p;
  }

  return {
    push(moves) {
      if (disposed || !moves.length) return;
      for (const m of moves) pending.push({ ...m, seq: seq++ });
      onStatus('pending');
      clearTimeout(timer);
      timer = setTimeout(() => enqueue(flushNow).catch(onFatal), DEBOUNCE_MS);
    },
    action(name, body = {}) {
      clearTimeout(timer);
      return enqueue(async () => {
        await flushNow().catch((e) => {
          onFatal(e);
          throw e;
        });
        return post(name, body);
      });
    },
    hint(cell) {
      clearTimeout(timer);
      return enqueue(async () => {
        await flushNow();
        const s = seq++; // hint de hamle kaydına girer; seq'i sıra gelince ayır
        try {
          return await post(`hint`, { seq: s, cell });
        } catch (e) {
          // Sunucu hint'i açıkça reddettiyse kaydedilmemiştir → seq'i geri ver.
          // (Ağ hatası sonrası tekrarda seq_gap gelirse hint aslında kaydedilmiştir; çağıran durumu yeniden yükler.)
          if (e instanceof ApiFailure && e.code === 'no_empty_cell' && seq === s + 1) seq = s;
          throw e;
        }
      });
    },
    autoPause<T>() {
      clearTimeout(timer);
      return enqueue(async () => {
        // Büyük birikim varsa önce normal paketler, sonuncusu duraklatmayla
        while (pending.length > BATCH) {
          await post('moves', { moves: pending.slice(0, BATCH) });
          pending = pending.slice(BATCH);
        }
        const batch = pending;
        const r = await post<T>('moves', { moves: batch, pause: true }, true);
        pending = pending.slice(batch.length);
        onStatus('ok');
        return r;
      });
    },
    exitAndPause() {
      if (disposed) return;
      clearTimeout(timer);
      // Kuyruktaki istekler de aynı hamleleri yollayabilir — sunucu tekrarları atlar, duraklatma idempotent
      // (200'den fazla bekleyen hamle varsa sonrakiler kaybolur; pratikte 400 ms'lik birikim birkaç hamle)
      postJson(url('moves'), { moves: pending.slice(0, BATCH), pause: true }, true).catch(() => {});
    },
    dispose() {
      disposed = true;
      clearTimeout(timer);
    },
  };
}
