import { useId } from 'react';
import styles from './lilies.module.css';

/*
 * Günkurusu teması süsleri — elle çizilmiş SVG lilyumlar (dış görsel yok). Renkler temadan: --lily-* (globals.css).
 * Yalnızca <html data-theme="rose">'da görünür (CSS); klasik temada display:none → hiç yer kaplamaz.
 * Hepsi pointer-events:none + aria-hidden: dokunmayı ve ekran okuyucuyu etkilemez.
 */

/** Tek taç yaprak (yukarı bakan, merkez 100,100): dış yapraklar geniş, iç yapraklar ince. */
const OUTER = 'M100 100 C 84 84, 80 48, 93 21 C 96 14, 104 14, 107 21 C 120 48, 116 84, 100 100 Z';
const INNER = 'M100 100 C 89 82, 87 52, 96 27 C 98 22, 102 22, 104 27 C 113 52, 111 82, 100 100 Z';

function Petal({ d, angle, grad }: { d: string; angle: number; grad: string }) {
  return (
    <g transform={`rotate(${angle} 100 100)`}>
      <path d={d} fill={`url(#${grad})`} />
      {/* orta damar + dipteki benekler (lilyumun "çilleri") */}
      <path d="M100 96 Q 98.5 62 100 30" stroke="var(--lily-vein)" strokeWidth="1.2" fill="none" opacity="0.6" />
      {[
        [96.5, 82],
        [103.5, 76],
        [97.5, 69],
        [102.5, 88],
        [99, 75],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="1.3" fill="var(--lily-vein)" opacity="0.75" />
      ))}
    </g>
  );
}

/** Açmış lilyum başı — viewBox 0..200, merkez (100,100). */
export function LilyHeadShapes({ id }: { id: string }) {
  const grad = `${id}-petal`;
  return (
    <>
      <defs>
        {/* Yaprak boyunca: dipte koyu pembe → uçta açık */}
        <linearGradient id={grad} gradientUnits="userSpaceOnUse" x1="100" y1="100" x2="100" y2="16">
          <stop offset="0" stopColor="var(--lily-petal-deep)" />
          <stop offset="0.55" stopColor="var(--lily-petal)" />
          <stop offset="1" stopColor="var(--lily-petal)" />
        </linearGradient>
      </defs>
      {[60, 180, 300].map((a) => (
        <Petal key={`i${a}`} d={INNER} angle={a} grad={grad} />
      ))}
      {[0, 120, 240].map((a) => (
        <Petal key={`o${a}`} d={OUTER} angle={a} grad={grad} />
      ))}
      {/* Başçıklar: yaprakların arasından çıkan 6 ince sap + pas rengi uç */}
      {[30, 90, 150, 210, 270, 330].map((a) => (
        <g key={`s${a}`} transform={`rotate(${a} 100 100)`}>
          <path d="M100 100 Q 103 78 100 58" stroke="var(--lily-leaf-deep)" strokeWidth="1.3" fill="none" />
          <ellipse cx="100" cy="56" rx="4.2" ry="1.8" fill="var(--lily-anther)" />
        </g>
      ))}
      {/* Dişicik */}
      <path d="M100 100 Q 97 80 101 62" stroke="var(--lily-leaf)" strokeWidth="1.8" fill="none" />
      <circle cx="101" cy="61" r="3" fill="var(--lily-leaf)" />
      <circle cx="100" cy="100" r="6" fill="var(--lily-leaf)" opacity="0.8" />
    </>
  );
}

export function LilyHead({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={className} viewBox="0 0 200 200" aria-hidden focusable="false">
      <LilyHeadShapes id={id} />
    </svg>
  );
}

function Leaf({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
      <path d="M0 0 C 14 -10, 40 -12, 74 0 C 40 8, 14 8, 0 0 Z" fill="var(--lily-leaf)" />
      <path d="M2 0 Q 36 -2 70 0" stroke="var(--lily-leaf-deep)" strokeWidth="1.1" fill="none" />
    </g>
  );
}

/** Dal: gövde + yapraklar + açmış lilyum + tomurcuk — viewBox 0..240 × 0..330, dip ortada (120,330). */
export function LilySprig({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={className} viewBox="0 0 240 330" aria-hidden focusable="false">
      <defs>
        <linearGradient id={`${id}-bud`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="var(--lily-leaf)" />
          <stop offset="0.45" stopColor="var(--lily-petal-deep)" />
          <stop offset="1" stopColor="var(--lily-petal)" />
        </linearGradient>
      </defs>
      {/* Gövde ve tomurcuk sapı */}
      <path d="M120 330 C 118 260, 104 200, 112 128" stroke="var(--lily-leaf-deep)" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M113 190 C 140 170, 170 140, 182 108" stroke="var(--lily-leaf-deep)" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Leaf transform="translate(118 292) rotate(-28)" />
      <Leaf transform="translate(117 262) rotate(205) scale(0.9)" />
      <Leaf transform="translate(110 226) rotate(-42) scale(0.8)" />
      <Leaf transform="translate(112 205) rotate(215) scale(0.7)" />
      {/* Tomurcuk */}
      <g transform="translate(183 110) rotate(18)">
        <path d="M0 0 C -9 -14, -8 -44, 0 -62 C 8 -44, 9 -14, 0 0 Z" fill={`url(#${id}-bud)`} />
        <path d="M0 -4 Q -1 -32 0 -56" stroke="var(--lily-vein)" strokeWidth="1" fill="none" opacity="0.5" />
      </g>
      {/* Açmış çiçek: baş viewBox'ı (0..200) gövdenin ucuna oturt */}
      <g transform="translate(112 112) rotate(-12) scale(0.92) translate(-100 -100)">
        <LilyHeadShapes id={id} />
      </g>
    </svg>
  );
}

/**
 * Sayfa süsü: ekran kenarlarından uzanan dallar + köşede bir çiçek (sabit, içeriğin ARKASINDA).
 * Kapsayıcı kendi katman bağlamını kurmalı (z-index'li konum ya da isolation: isolate) — süs z-index:-1 ile onun içinde kalır.
 */
export function LilyDecor() {
  return (
    <div className={styles.decor} aria-hidden>
      <LilySprig className={`${styles.sprig} ${styles.br}`} />
      <LilySprig className={`${styles.sprig} ${styles.bl}`} />
      <LilyHead className={`${styles.head} ${styles.tr}`} />
      <LilyHead className={`${styles.head} ${styles.tl}`} />
    </div>
  );
}

/** Izgaranın iki köşesine küçük çiçek (ızgaranın ÜSTÜNDE, dokunmayı engellemez). */
export function GridLilies() {
  return (
    <div className={styles.gridCorners} aria-hidden>
      <LilyHead className={`${styles.corner} ${styles.cornerTl}`} />
      <LilyHead className={`${styles.corner} ${styles.cornerBr}`} />
    </div>
  );
}
