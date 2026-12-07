'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  applyMove,
  cloneBoard,
  createBoard,
  hasNote,
  isFull,
  isValidMove,
  movesToRestore,
  peerNoteClears,
  type Board,
  type Move,
} from '@/core/board';
import { boxOf, colOf, parseGrid, rowOf } from '@/core/grid';
import { duelResult } from '@/core/duel';
import { nameSuffix } from '@/core/notify';
import { HINT_PENALTY_MS, formatDuration } from '@/core/rules';
import { Confetti } from '@/app/components/confetti';
import { GameSkeleton } from '@/app/components/game-skeleton';
import { GhostBars, GhostShowButton } from '@/app/components/ghost';
import { GridLilies, LilyDecor } from '@/app/components/lilies';
import { Heatmap } from '@/app/components/heatmap';
import { RivalLine, StandingsList } from '@/app/components/standings';
import type { AttemptView } from '@/server/attempts';
import type { Ghost } from '@/server/ghost';
import type { HeatmapPlayer } from '@/server/heatmap';
import type { PuzzleStandings } from '@/server/standings';
import styles from './game.module.css';
import { renderBoardImage, shareBoardImage } from './board-image';
import { HintDialog } from './hint-dialog';
import { ApiFailure, createSync, postJson, type Sync, type SyncStatus } from './sync';

interface Props {
  puzzle: { id: number; label: string; givens: string; difficulty: string; number: number };
  initialStandings: PuzzleStandings;
}

type Phase = 'loading' | 'playing' | 'solved' | 'error';

/** Geri al kaydı: bir kullanıcı eyleminin dokunduğu hücrelerin önceki hâli. */
type UndoEntry = { cell: number; value: number; notes: number }[];

interface Clock {
  ms: number; // `at` anındaki aktif süre
  at: number; // performance.now()
  running: boolean;
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const WRONG_SOLUTION = 'Çözüm hatalı';

/** Son yazılan rakamın animasyonu. key her yazışta artar → aynı hücreye tekrar yazınca da yeniden oynar. */
type Pop = { cell: number; key: number; hint: boolean };

/** Sonuç kartının başlığı: düello sonucu ya da "sıra rakipte". Yalnızca ilk denemede. */
function resultHeadline(standings: PuzzleStandings): { title: string; sub?: string } | null {
  const me = standings.entries.find((e) => e.isMe);
  if (!me || me.state !== 'solved' || me.rank === null) return null;
  const rivals = standings.entries.filter((e) => !e.isMe);
  const solved = rivals.filter((r) => r.state === 'solved' && r.rank !== null).sort((a, b) => a.rank! - b.rank!);
  if (!solved.length) {
    const waiting = rivals[0]?.displayName;
    return { title: 'Çözdün! 🎉', sub: waiting ? `Sıra ${waiting}${nameSuffix(waiting, 'loc')} — süren onu bekliyor` : undefined };
  }
  const best = solved[0];
  // Fark ekrandaki (aşağı yuvarlanmış) saniyelerden — kullanıcının kafadan yaptığı çıkarmayla tutsun
  const sec = (ms: number) => Math.floor(ms / 1000);
  const gap =
    me.finalTimeMs !== null && best.finalTimeMs !== null
      ? formatDuration(Math.abs(sec(me.finalTimeMs) - sec(best.finalTimeMs)) * 1000)
      : null;
  switch (duelResult(me.rank, best.rank!)) {
    case 'win':
      return { title: '🏆 Kazandın!', sub: gap ? `${best.displayName}${nameSuffix(best.displayName, 'abl')} ${gap} daha hızlı` : undefined };
    case 'loss':
      return { title: `${best.displayName} daha hızlıydı`, sub: gap ? `Aradaki fark ${gap}` : undefined };
    default:
      return { title: 'Berabere!', sub: 'Saniyesi saniyesine aynı' };
  }
}

export function Game({ puzzle, initialStandings }: Props) {
  const givens = useMemo(() => parseGrid(puzzle.givens), [puzzle.givens]);

  const [phase, setPhase] = useState<Phase>('loading');
  const [fatal, setFatal] = useState<string | null>(null);
  const [view, setView] = useState<AttemptView | null>(null);
  const [board, setBoardState] = useState<Board>(() => createBoard(givens));
  const [selected, setSelected] = useState<number | null>(null);
  const [noteMode, setNoteMode] = useState(false);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false); // hint / bitir / devam isteği sürerken giriş kilitli
  const [checking, setChecking] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [clock, setClock] = useState<Clock>({ ms: 0, at: 0, running: false });
  const [, setTick] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('ok');
  const [standings, setStandings] = useState(initialStandings);
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [ghostHidden, setGhostHidden] = useState(false);
  const [heatmaps, setHeatmaps] = useState<HeatmapPlayer[]>([]);
  // Hissiyat: yazılan rakam, hatalı kontrolde sallanma, çözüm kutlaması (hiçbiri doğruluk ipucu vermez)
  const [hintOpen, setHintOpen] = useState(false);
  const [askFile, setAskFile] = useState<File | null>(null);
  const [pop, setPop] = useState<Pop | null>(null);
  const [shake, setShake] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const popKey = useRef(0);
  const placed = (cell: number, hint = false) => setPop({ cell, key: ++popKey.current, hint });

  useEffect(() => {
    if (!celebrate) return;
    const id = setTimeout(() => setCelebrate(false), 3000);
    return () => clearTimeout(id);
  }, [celebrate]);

  // Gizle/göster tercihi cihazda kalsın
  useEffect(() => setGhostHidden(localStorage.getItem('sd-ghost-hidden') === '1'), []);
  const setGhostPref = (hidden: boolean) => {
    setGhostHidden(hidden);
    localStorage.setItem('sd-ghost-hidden', hidden ? '1' : '0');
  };

  // Ghost: süresi bana görünen (göz açılmış ya da ben çözmüşüm) bir rakip varsa çizelgesini getir
  const ghostKey = standings.entries
    .filter((e) => !e.isMe && e.finalTimeMs !== null)
    .map((e) => e.userId)
    .join(',');
  useEffect(() => {
    if (!ghostKey) return;
    let cancelled = false;
    fetch(`/api/puzzles/${puzzle.id}/ghosts`)
      .then((r) => (r.ok ? r.json() : []))
      .then((g: Ghost[]) => !cancelled && setGhosts(g))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ghostKey, puzzle.id]);

  // Takılma haritası: sonuç ekranında, ilk denemeyi çözmüşsem (sunucu da aynı kuralı uygular)
  const iSolvedFirst = standings.entries.some((e) => e.isMe && e.state === 'solved');
  const solvedCount = standings.entries.filter((e) => e.state === 'solved').length;
  useEffect(() => {
    if (phase !== 'solved' || !iSolvedFirst) return;
    let cancelled = false;
    fetch(`/api/puzzles/${puzzle.id}/heatmap`)
      .then((r) => (r.ok ? r.json() : []))
      .then((h: HeatmapPlayer[]) => !cancelled && setHeatmaps(h))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [phase, iSolvedFirst, solvedCount, puzzle.id]);

  async function refreshStandings() {
    try {
      const res = await fetch(`/api/puzzles/${puzzle.id}/standings`);
      if (res.ok) setStandings(await res.json());
    } catch {
      // sıralama yenilenemezse eskisi kalsın
    }
  }

  // Olay işleyicileri her zaman en güncel tahtayı görsün diye ref'te de tutuluyor
  const boardRef = useRef(board);
  const syncRef = useRef<Sync | null>(null);
  const undoRef = useRef<UndoEntry[]>([]);
  const loadRef = useRef<(again: boolean) => Promise<void>>(async () => {});

  const setBoard = (b: Board) => {
    boardRef.current = b;
    setBoardState(b);
  };

  function applyView(v: AttemptView) {
    setView(v);
    setHintsUsed(v.hintsUsed);
    setPaused(v.paused);
    setClock({ ms: v.activeMs, at: performance.now(), running: v.status === 'in_progress' && !v.paused });
    setPhase(v.status === 'solved' ? 'solved' : 'playing');
  }

  loadRef.current = async (again: boolean) => {
    syncRef.current?.dispose();
    syncRef.current = null;
    try {
      const v = await postJson<AttemptView>(`/api/puzzles/${puzzle.id}/open`, { again });
      const b = createBoard(givens);
      b.values = v.values;
      b.notes = v.notes;
      setBoard(b);
      undoRef.current = [];
      setSelected(null);
      if (v.status === 'in_progress') {
        syncRef.current = createSync({
          attemptId: v.attemptId,
          nextSeq: v.nextSeq,
          onStatus: setSyncStatus,
          onFatal: handleSyncFailure,
        });
      }
      applyView(v);
    } catch (e) {
      setFatal(e instanceof ApiFailure ? e.message : 'Sunucuya ulaşılamadı');
      setPhase('error');
    }
  };

  /** Sunucu hamleleri reddetti (başka sekme, bitmiş deneme…) → sunucudaki hâli yükle. */
  function handleSyncFailure(e: unknown) {
    console.warn('senkron hatası', e);
    setMessage(
      e instanceof ApiFailure && e.code === 'seq_conflict'
        ? 'Bu bulmaca başka bir sekmede de açık — tahta sunucudaki hâliyle yenilendi.'
        : 'Senkron sorunu — tahta sunucudaki hâliyle yenilendi.',
    );
    void loadRef.current(false);
  }

  // Otomatik duraklatma: sekme gizlenince (telefonda uygulamadan çıkınca da bu tetiklenir)
  const autoPauseRef = useRef(() => {});
  autoPauseRef.current = () => {
    const sync = syncRef.current;
    if (phase !== 'playing' || paused || !sync) return;
    setPaused(true);
    setClock((c) => ({ ms: c.ms + (performance.now() - c.at), at: performance.now(), running: false }));
    sync
      .autoPause<{ view: AttemptView | null }>()
      .then((r) => r.view && applyView(r.view))
      .catch(handleSyncFailure);
  };

  useEffect(() => {
    void loadRef.current(false);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') autoPauseRef.current();
    };
    // Sekme kapanırken / sayfadan çıkarken: bekleyen hamleler + duraklat, tek keepalive istekte
    const onExit = () => syncRef.current?.exitAndPause();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onExit);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onExit);
      // Uygulama içinde başka sayfaya geçmek de "oyundan çıkmak" sayılır
      syncRef.current?.exitAndPause();
      syncRef.current?.dispose();
    };
  }, []);

  // Saat: yalnızca akarken yeniden çiz
  useEffect(() => {
    if (!clock.running) return;
    const id = setInterval(() => setTick((t) => t + 1), 250);
    return () => clearInterval(id);
  }, [clock.running]);

  const activeMs = clock.running ? clock.ms + (performance.now() - clock.at) : clock.ms;
  const canEdit = phase === 'playing' && !paused && !busy;

  // ─── Hamleler ──────────────────────────────────────────────────────────────

  function commit(moves: Move[], undoable = true) {
    if (!moves.length) return;
    const b = cloneBoard(boardRef.current);
    const before = new Map<number, UndoEntry[number]>();
    for (const m of moves) {
      if (!isValidMove(b, m)) return; // savunma: geçersiz hamle hiç gönderilmesin
      if (!before.has(m.cell)) before.set(m.cell, { cell: m.cell, value: b.values[m.cell], notes: b.notes[m.cell] });
      applyMove(b, m);
    }
    if (undoable) undoRef.current.push([...before.values()]);
    setBoard(b);
    syncRef.current?.push(moves);
    setMessage(null);
  }

  function inputDigit(d: number, asNote: boolean) {
    if (!canEdit || selected === null) return;
    const b = boardRef.current;
    if (b.givens[selected]) return;
    if (asNote) {
      if (b.values[selected] === 0) commit([{ cell: selected, value: d, isNote: true }]);
    } else if (b.values[selected] === d) {
      commit([{ cell: selected, value: 0, isNote: false }]); // aynı rakama tekrar basmak siler
    } else {
      commit([{ cell: selected, value: d, isNote: false }, ...peerNoteClears(b, selected, d)]);
      placed(selected);
    }
  }

  function erase() {
    if (!canEdit || selected === null) return;
    const b = boardRef.current;
    if (b.givens[selected] || (b.values[selected] === 0 && b.notes[selected] === 0)) return;
    commit([{ cell: selected, value: 0, isNote: false }]);
  }

  function undo() {
    if (!canEdit) return;
    const entry = undoRef.current.pop();
    if (!entry) return;
    const b = boardRef.current;
    commit(entry.flatMap((c) => movesToRestore(b, c.cell, c)), false);
    setSelected(entry[0].cell);
  }

  // ─── Sunucu işlemleri ──────────────────────────────────────────────────────

  // ─── İpucu sorusu: +30 sn'lik ipucu mu, rakibe sormak mı ──────────────────

  const rivalName = standings.entries.find((e) => !e.isMe)?.displayName ?? null;
  const hintTarget: 'selected' | 'random' =
    selected !== null && !boardRef.current.givens[selected] ? 'selected' : 'random';

  // Panel açılınca süre DURUR (Emirhan istedi) — ızgara da gizlenir, yoksa panel açıkken bedava düşünülürdü.
  // Doldur → devam + hint (+30 sn); Vazgeç/kapat → devam; Sor → duraklatılmış kalır, cevap gelince "Devam et".
  function openHint() {
    if (!canEdit) return;
    setHintOpen(true);
    setAskFile(null);
    void pauseNow();
    if (!rivalName) return;
    // Görsel şimdi hazırlanır: iOS paylaşımı tıklama anında, beklemeden dosya ister
    renderBoardImage({
      board: boardRef.current,
      selected: hintTarget === 'selected' ? selected : null,
      label: puzzle.label,
      elapsed: formatDuration(totalMs),
    })
      .then(setAskFile)
      .catch((e) => console.warn('görsel hazırlanamadı', e));
  }

  function askRival() {
    if (!askFile || !rivalName) return;
    setHintOpen(false);
    const text = `Sudoku Düello · ${puzzle.label} — takıldım, yardım et! (görsel indirildi, ekle)`;
    shareBoardImage(askFile, text)
      .then((r) => {
        if (r === 'shared') setMessage(`📸 Gönderildi — bakalım ${rivalName} ne diyecek 👀`);
        // Bilgisayar: paylaşım menüsü yok → görsel indirildi, WhatsApp Web açıldı; ekleyip göndermek kullanıcıda
        if (r === 'fallback') setMessage('📸 Görsel indirildi — WhatsApp’ta sohbete ekleyip gönder');
      })
      .catch(() => setMessage('Paylaşılamadı — tekrar dene'));
  }

  async function chooseHint() {
    setHintOpen(false);
    if (await resumeNow()) await requestHint(true);
  }

  function dismissHint() {
    setHintOpen(false);
    void resumeNow();
  }

  /** afterResume: panelden geliyor — closure'daki canEdit/paused eski (resume yeni bitti), kontrol atlanır. */
  async function requestHint(afterResume = false) {
    const sync = syncRef.current;
    if ((!afterResume && !canEdit) || !sync) return;
    setBusy(true);
    try {
      const r = await sync.hint<{ cell: number; value: number; hintsUsed: number }>(selected);
      const b = cloneBoard(boardRef.current);
      const clears = peerNoteClears(b, r.cell, r.value);
      applyMove(b, { cell: r.cell, value: r.value, isNote: false }); // sunucu kaydetti, tekrar gönderme
      setBoard(b);
      setHintsUsed(r.hintsUsed);
      setSelected(r.cell);
      placed(r.cell, true);
      undoRef.current = []; // hint'in yazdığı hücre geri alınamasın
      if (clears.length) commit(clears, false);
      setMessage(null);
    } catch (e) {
      if (e instanceof ApiFailure && e.code === 'no_empty_cell') setMessage(e.message);
      else handleSyncFailure(e);
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    const sync = syncRef.current;
    if (!canEdit || !sync || !isFull(boardRef.current)) return;
    setBusy(true);
    setChecking(true);
    try {
      const r = await sync.action<{ correct: boolean; view: AttemptView }>('finish');
      if (r.correct) {
        syncRef.current?.dispose();
        syncRef.current = null;
        setSelected(null);
        setPop(null);
        setCelebrate(true);
        void refreshStandings(); // artık rakip süresi görünür
      } else {
        setMessage(WRONG_SOLUTION);
        setShake(true); // ızgaranın tamamı sallanır — hangi hücre olduğu söylenmez
      }
      applyView(r.view);
    } catch (e) {
      handleSyncFailure(e);
    } finally {
      setBusy(false);
      setChecking(false);
    }
  }

  /** Hemen gizle ve saati dondur; sunucu kendi saatiyle kaydeder, yanıtla saat düzelir. */
  async function pauseNow() {
    const sync = syncRef.current;
    if (!sync) return;
    setPaused(true);
    setClock((c) => ({ ms: c.ms + (performance.now() - c.at), at: performance.now(), running: false }));
    try {
      applyView(await sync.action<AttemptView>('pause'));
    } catch (e) {
      handleSyncFailure(e);
    }
  }

  /** Devam: ızgara ancak sunucu saati yeniden başlatınca açılır. İstekler sync kuyruğunda sıralı (pause'u geçemez). */
  async function resumeNow(): Promise<boolean> {
    const sync = syncRef.current;
    if (!sync) return false;
    setBusy(true);
    try {
      applyView(await sync.action<AttemptView>('resume'));
      return true;
    } catch (e) {
      handleSyncFailure(e);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function togglePause() {
    if (phase !== 'playing' || busy || !syncRef.current) return;
    if (!paused) await pauseNow();
    else await resumeNow();
  }

  async function playAgain() {
    setPhase('loading');
    setMessage(null);
    await loadRef.current(true);
  }

  // ─── Klavye ────────────────────────────────────────────────────────────────

  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    if (hintOpen) return; // diyalog açıkken klavye ona ait (Esc kapatır)
    if (e.ctrlKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      undo();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Shift+rakam: tarayıcı/klavye düzenine göre key '!' vb. olabilir → code'dan oku
    const digit = /^(Digit|Numpad)([1-9])$/.exec(e.code)?.[2];
    if (digit) {
      e.preventDefault();
      inputDigit(Number(digit), noteMode !== e.shiftKey);
      return;
    }
    const arrows: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    if (e.key in arrows) {
      e.preventDefault();
      const [dr, dc] = arrows[e.key];
      const cur = selected ?? 40;
      const r = (rowOf(cur) + dr + 9) % 9;
      const c = (colOf(cur) + dc + 9) % 9;
      setSelected(r * 9 + c);
      return;
    }
    switch (e.key) {
      case 'Backspace':
      case 'Delete':
      case '0':
        e.preventDefault();
        erase();
        break;
      case 'n':
      case 'N':
        setNoteMode((m) => !m);
        break;
      case 'p':
      case 'P':
      case 'Escape':
        void togglePause();
        break;
      case 'Enter':
        void submit();
        break;
    }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  // ─── Görünüm ───────────────────────────────────────────────────────────────

  const totalMs = activeMs + hintsUsed * HINT_PENALTY_MS;
  const myFilled = board.values.reduce((n, v, i) => n + (v !== 0 && !board.givens[i] ? 1 : 0), 0);
  const full = isFull(board);
  const digitCounts = useMemo(() => {
    const c = new Array(10).fill(0);
    for (const v of board.values) c[v]++;
    return c;
  }, [board]);

  if (phase === 'error') {
    return (
      <main className="stack">
        <Link href={`/?d=${puzzle.difficulty}`} className="muted">← Kütüphane</Link>
        <p className="error">{fatal}</p>
        <button onClick={() => location.reload()}>Tekrar dene</button>
      </main>
    );
  }

  const selValue = selected !== null ? board.values[selected] : 0;
  const headline = phase === 'solved' ? resultHeadline(standings) : null;

  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <Link href={`/?d=${puzzle.difficulty}`} className={styles.back} aria-label="Kütüphane">←</Link>
        <div className={styles.title}>
          <strong>{puzzle.label}</strong>
          {view && !view.isFirstAttempt && <span className="muted"> · tekrar</span>}
        </div>
        <div className={styles.clock} aria-live="off">
          <span className={styles.time}>{phase === 'loading' ? '–:––' : formatDuration(phase === 'solved' && view?.finalTimeMs != null ? view.finalTimeMs : totalMs)}</span>
          {hintsUsed > 0 && <span className={styles.penalty}>ipucu +{formatDuration(hintsUsed * HINT_PENALTY_MS)}</span>}
        </div>
        {phase === 'playing' && (
          <button className={styles.iconBtn} onClick={togglePause} disabled={busy} aria-label={paused ? 'Devam et' : 'Duraklat'}>
            {paused ? '▶' : '❚❚'}
          </button>
        )}
      </header>

      <RivalLine standings={standings} onChange={setStandings} />

      {phase === 'playing' && ghosts.length > 0 &&
        (ghostHidden ? (
          <GhostShowButton onShow={() => setGhostPref(false)} />
        ) : (
          <GhostBars ghosts={ghosts} myFilled={myFilled} myMs={totalMs} onHide={() => setGhostPref(true)} />
        ))}

      <LilyDecor />
      {celebrate && <Confetti />}

      <HintDialog
        open={hintOpen && phase === 'playing'}
        target={hintTarget}
        rivalName={rivalName}
        imageReady={askFile !== null}
        onHint={() => void chooseHint()}
        onAsk={askRival}
        onClose={dismissHint}
      />

      <div className={`${styles.boardWrap} ${shake ? styles.shake : ''}`} onAnimationEnd={(e) => e.target === e.currentTarget && setShake(false)}>
        <GridLilies />
        {phase === 'loading' ? (
          <GameSkeleton inline />
        ) : paused ? (
          <div className={styles.overlay}>
            <span className={styles.pauseIcon} aria-hidden>❚❚</span>
            <p>Duraklatıldı</p>
            <span className={styles.pauseNote}>Süre durdu, ızgara gizli</span>
            <button onClick={togglePause} disabled={busy}>{busy ? 'Devam ediliyor…' : 'Devam et'}</button>
          </div>
        ) : (
          <div className={`${styles.grid} ${celebrate ? styles.wave : ''}`} role="grid" aria-label="Sudoku ızgarası">
            {board.values.map((v, i) => {
              const isSel = i === selected;
              const peer =
                selected !== null &&
                !isSel &&
                (rowOf(i) === rowOf(selected) || colOf(i) === colOf(selected) || boxOf(i) === boxOf(selected));
              const same = selValue !== 0 && v === selValue && !isSel;
              const cls = [
                styles.cell,
                board.givens[i] ? styles.given : styles.entered,
                peer && styles.peer,
                same && styles.same,
                isSel && styles.selected,
                colOf(i) % 3 === 2 && colOf(i) !== 8 && styles.boxRight,
                rowOf(i) % 3 === 2 && rowOf(i) !== 8 && styles.boxBottom,
              ]
                .filter(Boolean)
                .join(' ');
              const popped = pop?.cell === i && v !== 0 ? pop : null;
              return (
                <button
                  key={i}
                  className={cls}
                  style={celebrate ? ({ '--d': rowOf(i) + colOf(i) } as React.CSSProperties) : undefined}
                  onClick={() => setSelected(i)}
                  disabled={phase !== 'playing'}
                  aria-label={`Satır ${rowOf(i) + 1}, sütun ${colOf(i) + 1}${v ? `: ${v}` : ', boş'}`}
                >
                  {popped?.hint && <span key={`f${popped.key}`} className={styles.hintFlash} aria-hidden />}
                  {v !== 0 ? (
                    <span key={popped?.key ?? 0} className={popped ? styles.pop : styles.digit}>
                      {v}
                    </span>
                  ) : board.notes[i] ? (
                    <span className={styles.notes}>
                      {DIGITS.map((d) => (
                        <span key={d} className={selValue === d && hasNote(board, i, d) ? styles.noteHit : undefined}>
                          {hasNote(board, i, d) ? d : ''}
                        </span>
                      ))}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {phase === 'solved' && view ? (
        <section className={`card stack ${styles.result}`}>
          {view.isFirstAttempt && headline && (
            <div className={styles.headline}>
              <h2>{headline.title}</h2>
              {headline.sub && <div className="muted">{headline.sub}</div>}
            </div>
          )}
          <div>
            <div className={styles.bigTime}>{formatDuration(view.finalTimeMs ?? 0)}</div>
            <div className="muted">
              {formatDuration(view.activeMs)} çözüm
              {view.hintsUsed > 0 && ` + ${view.hintsUsed} ipucu (${formatDuration(view.hintsUsed * HINT_PENALTY_MS)})`}
              {view.failedChecks > 0 && ` · ${view.failedChecks} hatalı kontrol`}
            </div>
            {!view.isFirstAttempt && <div className="muted">Tekrar deneme — sıralamayı değiştirmez</div>}
          </div>
          <StandingsList standings={standings} onChange={setStandings} />
          <div className={styles.actionsRow}>
            <Link href={`/?d=${puzzle.difficulty}`} className={styles.linkBtn}>Kütüphane</Link>
            {standings.entries.some((e) => e.isMe && e.state === 'solved') && (
              <Link href={`/play/${puzzle.difficulty}/${puzzle.number}/replay`} className={styles.linkBtnGhost}>
                ▶ Replay
              </Link>
            )}
            <button className="ghost" onClick={playAgain}>Tekrar çöz</button>
          </div>
        </section>
      ) : (
        <section className={styles.controls} aria-hidden={paused}>
          <div className={styles.tools}>
            <button className={styles.tool} onClick={undo} disabled={!canEdit}>
              <span aria-hidden>↶</span>Geri al
            </button>
            <button className={styles.tool} onClick={erase} disabled={!canEdit}>
              <span aria-hidden>⌫</span>Sil
            </button>
            <button
              className={`${styles.tool} ${noteMode ? styles.toolOn : ''}`}
              onClick={() => setNoteMode((m) => !m)}
              aria-pressed={noteMode}
              disabled={phase !== 'playing' || paused}
            >
              <span aria-hidden>✎</span>Not {noteMode ? 'açık' : 'kapalı'}
            </button>
            <button className={styles.tool} onClick={openHint} disabled={!canEdit}>
              <span aria-hidden>💡</span>İpucu
            </button>
          </div>
          <div className={`${styles.pad} ${noteMode ? styles.padNote : ''}`}>
            {DIGITS.map((d) => (
              <button
                key={d}
                className={`${styles.padKey} ${digitCounts[d] >= 9 ? styles.padDone : ''}`}
                onClick={() => inputDigit(d, noteMode)}
                disabled={!canEdit}
                aria-label={noteMode ? `${d} (not)` : String(d)}
              >
                {d}
              </button>
            ))}
          </div>
          {message && (
            <p className={`${styles.message} ${message === WRONG_SOLUTION ? styles.messageBad : ''}`} role="status">
              {message}
            </p>
          )}
          <button className={`${styles.finish} ${canEdit && full ? styles.finishReady : ''}`} onClick={submit} disabled={!canEdit || !full}>
            {checking ? 'Kontrol ediliyor…' : 'Bitir'}
          </button>
          {syncStatus === 'offline' && <p className={styles.offline} role="status">Bağlantı yok — hamleler bekliyor, süre sunucuda akıyor</p>}
          <p className={styles.hintLine}>Klavye: 1–9 · Shift+rakam not · N not modu · Sil · Ctrl+Z · P duraklat · Enter bitir</p>
        </section>
      )}

      {phase === 'solved' && heatmaps.length > 0 && (
        <Heatmap players={heatmaps} values={board.values} givens={board.givens} />
      )}
    </main>
  );
}
