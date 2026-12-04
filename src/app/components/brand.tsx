import styles from './brand.module.css';

/** Uygulama ikonunun küçük kopyası (icon-art.tsx ile aynı motif: 3×3 kutu, ortası rakip turuncusu). */
export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <span className={styles.mark} style={{ '--s': `${size}px` } as React.CSSProperties} aria-hidden>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={i === 4 ? styles.center : undefined} />
      ))}
    </span>
  );
}

/** İşaret + "Sudoku Düello" yazısı. */
export function Brand({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  return (
    <span className={`${styles.brand} ${size === 'lg' ? styles.lg : ''}`}>
      <BrandMark size={size === 'lg' ? 44 : 22} />
      <span className={styles.word}>
        Sudoku <span className={styles.duel}>Düello</span>
      </span>
    </span>
  );
}
