import { hasNote, type Board } from '@/core/board';
import { colOf, rowOf } from '@/core/grid';

/**
 * "Rakibine sor" için ızgaranın PNG'si — canvas'a doğrudan çizilir (ekran görüntüsü kütüphanesi yok, net ve küçük).
 * Görsel tema bağımsız AÇIK renkte (WhatsApp'ta herkes aynı görsün). Mesaj resmin içinde: iOS WhatsApp'ta
 * dosya + metin birlikte paylaşılınca metin bazen düşüyor, bu yüzden yalnızca dosya paylaşılır.
 */

const W = 1080;
const PAD = 48;
const GRID = W - PAD * 2;
const HEAD = 190;
const FOOT = 84;
const H = HEAD + GRID + FOOT;

// Görselin paleti gönderenin temasına uyar (her zaman AÇIK ton — WhatsApp'ta herkes aynı görsün)
const CLASSIC = {
  bg: '#f6f4ef',
  surface: '#ffffff',
  text: '#1d1e21',
  muted: '#6b6e76',
  thin: '#dcd8cf',
  thick: '#55575c',
  me: '#2f5fd0',
  rival: '#c2671b',
  mark: 'rgba(242, 138, 75, 0.28)',
  brand: '#2f5fd0',
  brandCenter: '#f28a4b',
};
const ROSE: typeof CLASSIC = {
  bg: '#f8efee',
  surface: '#fffafa',
  text: '#3a2a2e',
  muted: '#7a6268',
  thin: '#ead6d5',
  thick: '#6b5358',
  me: '#943f58',
  rival: '#b4576e', // sorulan kutunun çerçevesi: gül
  mark: 'rgba(217, 138, 160, 0.3)',
  brand: '#b4576e',
  brandCenter: '#a9d4b9',
};
let C = CLASSIC;

export interface BoardImageInput {
  board: Board;
  selected: number | null;
  label: string; // "Kolay #12"
  elapsed: string; // "4:32"
}

export async function renderBoardImage({ board, selected, label, elapsed }: BoardImageInput): Promise<File> {
  C = document.documentElement.dataset.theme === 'rose' ? ROSE : CLASSIC;
  await document.fonts?.ready;
  // next/font'un ürettiği aile adı (ör. "__Nunito_abc, …") — sayfadaki fontla aynı görünsün
  const family = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif';
  const font = (weight: number, px: number) => `${weight} ${px}px ${family}`;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  // ─── Başlık: logo + ad, sağda bulmaca ve süre, altında yardım çağrısı
  drawMark(ctx, PAD, 40, 56);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.text;
  ctx.font = font(800, 38);
  ctx.textAlign = 'left';
  ctx.fillText('Sudoku', PAD + 74, 68);
  const sudokuW = ctx.measureText('Sudoku ').width;
  ctx.fillStyle = C.rival;
  ctx.fillText('Düello', PAD + 74 + sudokuW, 68);

  ctx.textAlign = 'right';
  ctx.fillStyle = C.text;
  ctx.font = font(800, 38);
  ctx.fillText(label, W - PAD, 60);
  ctx.fillStyle = C.muted;
  ctx.font = font(600, 28);
  ctx.fillText(`⏱ ${elapsed}`, W - PAD, 100);

  ctx.textAlign = 'left';
  ctx.fillStyle = C.text;
  ctx.font = font(800, 40);
  const ask = selected !== null && board.values[selected] === 0 && !board.givens[selected]
    ? 'Takıldım 🙈 İşaretli kutuya ne gelir?'
    : 'Takıldım 🙈 Yardım et!';
  ctx.fillText(ask, PAD, 150);

  // ─── Izgara
  const x0 = PAD;
  const y0 = HEAD;
  const cell = GRID / 9;
  ctx.fillStyle = C.surface;
  roundRect(ctx, x0, y0, GRID, GRID, 18);
  ctx.fill();

  if (selected !== null) {
    ctx.fillStyle = C.mark;
    ctx.fillRect(x0 + colOf(selected) * cell, y0 + rowOf(selected) * cell, cell, cell);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 81; i++) {
    const cx = x0 + colOf(i) * cell;
    const cy = y0 + rowOf(i) * cell;
    const v = board.values[i];
    if (v) {
      ctx.fillStyle = board.givens[i] ? C.text : C.me;
      ctx.font = font(board.givens[i] ? 800 : 600, cell * 0.58);
      ctx.fillText(String(v), cx + cell / 2, cy + cell / 2 + cell * 0.03);
    } else if (board.notes[i]) {
      ctx.fillStyle = C.muted;
      ctx.font = font(600, cell * 0.22);
      for (let d = 1; d <= 9; d++) {
        if (!hasNote(board, i, d)) continue;
        const nx = cx + (((d - 1) % 3) + 0.5) * (cell / 3);
        const ny = cy + (Math.floor((d - 1) / 3) + 0.5) * (cell / 3);
        ctx.fillText(String(d), nx, ny + 1);
      }
    }
  }

  // Çizgiler: ince hücre, kalın kutu
  for (let k = 1; k < 9; k++) {
    const thick = k % 3 === 0;
    ctx.strokeStyle = thick ? C.thick : C.thin;
    ctx.lineWidth = thick ? 5 : 2;
    line(ctx, x0 + k * cell, y0, x0 + k * cell, y0 + GRID);
    line(ctx, x0, y0 + k * cell, x0 + GRID, y0 + k * cell);
  }
  ctx.strokeStyle = C.thick;
  ctx.lineWidth = 6;
  roundRect(ctx, x0, y0, GRID, GRID, 18);
  ctx.stroke();

  if (selected !== null) {
    ctx.strokeStyle = C.rival;
    ctx.lineWidth = 8;
    roundRect(ctx, x0 + colOf(selected) * cell + 6, y0 + rowOf(selected) * cell + 6, cell - 12, cell - 12, 12);
    ctx.stroke();
  }

  // ─── Alt not
  ctx.fillStyle = C.muted;
  ctx.font = font(600, 26);
  ctx.textAlign = 'center';
  ctx.fillText('Sudoku Düello · cevabı yaz, ben dolduruyorum 😇', W / 2, HEAD + GRID + FOOT / 2 + 4);

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
  if (!blob) throw new Error('Görsel oluşturulamadı');
  return new File([blob], `sudoku-${label.replace(/\W+/g, '-').toLowerCase()}.png`, { type: 'image/png' });
}

/** Paylaş: telefonda sistem paylaşım menüsü (WhatsApp → kişi), olmazsa indir + WhatsApp Web. */
export async function shareBoardImage(file: File, fallbackText: string): Promise<'shared' | 'cancelled' | 'fallback'> {
  // Bu çağrı tıklama işleyicisinde, await'ten ÖNCE yapılmalı (iOS kullanıcı etkileşimi ister) — dosya önceden hazır
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      throw e;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  // wa.me yönlendirmesi 4 baytlık emojiyi bozuyor → doğrudan api.whatsapp.com
  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(fallbackText)}`, '_blank', 'noopener');
  return 'fallback';
}

function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.fillStyle = C.brand;
  roundRect(ctx, x, y, s, s, s * 0.26);
  ctx.fill();
  const pad = s * 0.16;
  const gap = s * 0.06;
  const t = (s - pad * 2 - gap * 2) / 3;
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i === 4 ? C.brandCenter : '#ffffff';
    roundRect(ctx, x + pad + (i % 3) * (t + gap), y + pad + Math.floor(i / 3) * (t + gap), t, t, t * 0.2);
    ctx.fill();
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
