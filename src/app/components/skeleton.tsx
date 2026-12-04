import styles from './skeleton.module.css';

/** İskelet blok: sayfa sunucuda hazırlanırken gerçek düzenin yerinde parlayan gri kutu. */
export function Bone({
  w = '100%',
  h = 16,
  r,
  className,
  style,
}: {
  w?: number | string;
  h?: number | string;
  r?: number | string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      className={`${styles.bone} ${className ?? ''}`}
      style={{ width: w, height: h, borderRadius: r, ...style }}
      aria-hidden
    />
  );
}

/** Ekran okuyucuya tek bir "yükleniyor" duyurusu (blokların kendisi gizli). */
export function LoadingLabel({ text = 'Yükleniyor…' }: { text?: string }) {
  return (
    <span role="status" className={styles.srOnly}>
      {text}
    </span>
  );
}
