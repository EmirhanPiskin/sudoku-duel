/**
 * Bildirim metinleri — saf fonksiyonlar (uygulama içi liste ve Web Push aynı metni kullanır).
 */
import { DIFFICULTY_LABEL_TR, type Difficulty } from './difficulty';
import type { DuelResult } from './duel';
import { formatDuration } from './rules';

/**
 * Sayıdan sonra belirtme hâli eki (ünlü uyumu + kaynaştırma ünsüzü), sayının okunuşunun son kelimesine göre:
 * 1 bir→'i, 2 iki→'yi, 3 üç→'ü, 6 altı→'yı, 9 dokuz→'u, 10 on→'u, 40 kırk→'ı …
 */
export function accusativeSuffix(n: number): string {
  const units = ["'ı", "'i", "'yi", "'ü", "'ü", "'i", "'yı", "'yi", "'i", "'u"]; // 0 kullanılmaz
  const tens = ["'ı", "'u", "'yi", "'u", "'ı", "'yi", "'ı", "'i", "'i", "'ı"]; // on, yirmi, otuz, kırk, elli, altmış, yetmiş, seksen, doksan
  const abs = Math.abs(Math.trunc(n));
  if (abs === 0) return "'ı"; // sıfır
  if (abs % 10 !== 0) return units[abs % 10];
  if (abs % 100 !== 0) return tens[(abs / 10) % 10];
  if (abs % 1000 !== 0) return "'ü"; // yüz
  return "'i"; // bin
}

/**
 * Özel isme hâl eki: son ünlüye göre a/e.
 * - bulunma ('da) / ayrılma ('dan): sert ünsüzle (f s t k ç ş h p) bitiyorsa d→t — Belinay'da, Mert'ten.
 * - yönelme ('a): ünlüyle bitiyorsa kaynaştırma y — Emirhan'a, Mert'e, Ece'ye.
 * Ünlüsü olmayan isimde (kısaltma) 'e' varsayılır.
 */
export function nameSuffix(name: string, kind: 'loc' | 'abl' | 'dat'): string {
  const lower = name.trim().toLocaleLowerCase('tr');
  const vowels = [...lower].filter((c) => 'aıoueiöü'.includes(c));
  const back = 'aıou'.includes(vowels.at(-1) ?? 'e');
  const a = back ? 'a' : 'e';
  if (kind === 'dat') return `'${'aıoueiöü'.includes(lower.at(-1) ?? '') ? 'y' : ''}${a}`;
  const hard = 'fstkçşhp'.includes(lower.at(-1) ?? '');
  return `'${hard ? 't' : 'd'}${a}${kind === 'abl' ? 'n' : ''}`;
}

export interface RivalSolvedFacts {
  actorName: string;
  difficulty: Difficulty;
  number: number;
  actorMs: number | null; // null = alıcıya gizli (çözmedi ve göz açmadı)
  mine: { ms: number; result: DuelResult } | null; // alıcı ilk denemede çözdüyse
}

export function rivalSolvedText(f: RivalSolvedFacts): string {
  const label = `${DIFFICULTY_LABEL_TR[f.difficulty]} #${f.number}${accusativeSuffix(f.number)}`;
  const when = f.actorMs !== null ? ` ${formatDuration(f.actorMs)} sürede` : '';
  const base = `${f.actorName} ${label}${when} çözdü`;
  if (!f.mine) return `${base}, senin sıran 👀`;
  const mine = formatDuration(f.mine.ms);
  if (f.mine.result === 'win') return `${base} — sen gerçekten ondan çok daha iyisin 🏆 (${mine})`;
  if (f.mine.result === 'loss') return `${base} — artık onun senden daha iyi olduğunu kabul etmelisin (senin süren ${mine})`;
  return `${base} — berabere! (${mine})`;
}
