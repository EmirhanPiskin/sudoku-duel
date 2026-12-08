'use client';

import { useEffect, useRef } from 'react';
import { nameSuffix } from '@/core/notify';
import styles from './hint-dialog.module.css';

interface Props {
  open: boolean;
  /** Hint neyi açacak: seçili kutu mu, rastgele boş kutu mu */
  target: 'selected' | 'random';
  rivalName: string | null; // yoksa "sor" seçeneği çıkmaz
  imageReady: boolean; // paylaşılacak görsel hazır mı (iOS paylaşımı tıklama anında dosya ister)
  onHint: () => void;
  onAsk: () => void;
  onClose: () => void;
}

/** İpucu öncesi soru: +30 sn'lik ipucu mu, yoksa rakibe WhatsApp'tan sormak mı (ceza yok). */
export function HintDialog({ open, target, rivalName, imageReady, onHint, onAsk, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  // Yerel 'close' olayı programla kapatınca da gelir; onClose yalnızca kullanıcı kapattıysa (Esc) çağrılsın —
  // yoksa "Doldur"dan sonra ikinci bir "vazgeç" (devam isteği) giderdi
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.sheet}
      onClose={() => openRef.current && onClose()}
      onClick={(e) => e.target === e.currentTarget && onClose()} // arka plana dokununca kapan
      aria-labelledby="hint-title"
    >
      <div className={styles.body}>
        <span className={styles.grip} aria-hidden />
        <h2 id="hint-title" className={styles.title}>Takıldın mı? 🙈</h2>
        <p className={styles.lead}>Süre durdu. İki yolun var:</p>

        <button className={styles.option} onClick={onHint} autoFocus>
          <span className={styles.icon} aria-hidden>💡</span>
          <span className={styles.text}>
            <strong>{target === 'selected' ? 'Seçili kutuyu doldur' : 'Rastgele bir kutuyu doldur'}</strong>
            <span className={styles.sub}>
              Doğru rakam yazılır · süren +30 sn
              {rivalName && ` (Bence ${rivalName}${nameSuffix(rivalName, 'dat')} sor)`}
            </span>
          </span>
          <span className={`${styles.tag} ${styles.tagCost}`}>+30 sn</span>
        </button>

        {rivalName && (
          <button className={styles.option} onClick={onAsk} disabled={!imageReady}>
            <span className={styles.icon} aria-hidden>📸</span>
            <span className={styles.text}>
              <strong>
                {rivalName}
                {nameSuffix(rivalName, 'dat')} sor
              </strong>
              <span className={styles.sub}>Gurur yapmaya gerek yok, {rivalName} anlayışlıdır 😝 Izgaranın fotoğrafı WhatsApp&apos;tan gider</span>
            </span>
            <span className={`${styles.tag} ${styles.tagFree}`}>bedava</span>
          </button>
        )}

        <button className={styles.cancel} onClick={onClose}>
          Vazgeç, kendim bulurum 💪
        </button>
      </div>
    </dialog>
  );
}
